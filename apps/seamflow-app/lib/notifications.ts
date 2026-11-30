// ============================================================================
// Push notifications — Phase 1.8
//
// Lifecycle on a physical device:
//   1. User signs in → ensurePushRegistered() is called.
//   2. If permissions weren't decided, prompt the OS for permission.
//   3. If granted, fetch the Expo push token via Notifications.getExpoPushTokenAsync
//      (using the projectId baked into app.json).
//   4. POST it to /me/device-tokens. The server upserts.
// On sign-out we DELETE /me/device-tokens/<token> to stop fan-out to the
// signed-out user.
//
// Foreground UX: by default Expo would suppress banner notifications while
// the app is foregrounded. We override that so the tailor sees the toast
// even if they're already in the app — useful for status confirmations.
//
// Tap UX: when the user taps a notification, the `data` payload tells us
// which order to navigate to. We resolve this lazily — the listener is
// installed at the app root so it survives tab switches.
// ============================================================================

import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import type * as ExpoNotifications from 'expo-notifications';
import type { DeviceLanguage, DevicePlatform } from '@seamflow/schemas';
import { api } from './api';
import { canUsePushNotifications } from './platform-capabilities';
import { useMode } from './mode';

// Lazy-load native modules so a stale dev APK (built before 1.8 added push)
// doesn't crash the whole app at module init. Each getter returns null when
// the native side is missing; the push code paths just become no-ops.
let DeviceMod: typeof import('expo-device') | null = null;
function getDevice(): typeof import('expo-device') | null {
  if (DeviceMod) return DeviceMod;
  try {
    DeviceMod = require('expo-device') as typeof import('expo-device');
    return DeviceMod;
  } catch {
    return null;
  }
}

let NotificationsMod: typeof ExpoNotifications | null = null;
let notificationsModResolved = false;
function getNotifications(): typeof ExpoNotifications | null {
  if (notificationsModResolved) return NotificationsMod;
  notificationsModResolved = true;
  try {
    NotificationsMod = require('expo-notifications') as typeof ExpoNotifications;
    return NotificationsMod;
  } catch {
    return null;
  }
}

let lastRegisteredToken: string | null = null;
/** What the server was last told for `lastRegisteredToken`, so a changed language re-registers. */
let lastRegisteredLanguage: string | null = null;

// Show banner + play sound even when the app is foregrounded so the tailor
// gets confirmation for self-triggered events. Wrapped so a missing native
// module on a stale dev APK doesn't break module init.
{
  const N = getNotifications();
  if (N) {
    N.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
}

/**
 * Register the current device's Expo push token with the backend. Idempotent
 * — safe to call multiple times. Resolves to the token string on success,
 * `null` when push isn't available (simulator, denied permission, missing
 * project id, etc.). Never throws.
 */
export async function ensurePushRegistered(language?: DeviceLanguage): Promise<string | null> {
  // Web has no native push (and web push is unreliable in iOS PWAs) — bail
  // before touching any native module. See lib/platform-capabilities.ts.
  if (!canUsePushNotifications) return null;
  try {
    const Device = getDevice();
    // If expo-device's native module isn't in the APK (stale dev build),
    // err on the side of attempting registration anyway. The Expo push
    // server will reject if the bundle/device combo can't deliver.
    if (Device && !Device.isDevice) {
      // Push notifications only work on physical devices. Bail silently.
      return null;
    }

    const Notifications = getNotifications();
    if (!Notifications) {
      // expo-notifications native module not in this APK (stale dev build).
      // Skip silently — push is just disabled until rebuild.
      return null;
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== 'granted') {
      // User said no. We won't re-prompt automatically — they can flip it
      // in OS settings or via a future in-app re-ask UI.
      return null;
    }

    const projectId = resolveProjectId();
    if (!projectId) {
      // Without a projectId Expo can't issue a managed-credentials token.
      // Should never happen in a properly configured Expo project.
      return null;
    }

    const tokenResp = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenResp.data;

    // Skip the round-trip if we registered this exact token this session.
    if (lastRegisteredToken === token && (language ?? null) === lastRegisteredLanguage) return token;

    await api.notifications.registerToken({
      expoToken: token,
      platform: currentPlatform(),
      ...(language ? { language } : {}),
    });
    lastRegisteredToken = token;
    lastRegisteredLanguage = language ?? null;
    return token;
  } catch {
    // Network down on first run, permission revoked between checks, etc.
    // Never block the sign-in flow on push wiring.
    return null;
  }
}

/**
 * Detach this device on sign-out so the backend stops pushing to a token
 * that may end up belonging to a different user (rare but possible if two
 * tailors share a device).
 */
/**
 * The OS notification permission, read WITHOUT prompting.
 *
 * `ensurePushRegistered` asks, which is right at the moment someone opts in and
 * wrong on a settings screen — opening a screen must not raise a system dialog.
 * This only reads, so the preferences screen can explain itself when every
 * switch on it is moot because the OS is dropping the notifications.
 *
 * 'unavailable' covers a build whose native module is missing, which is a real
 * state on a stale dev client and must not be reported as a denial.
 */
export async function getPushPermissionState(): Promise<
  'granted' | 'denied' | 'undetermined' | 'unavailable'
> {
  if (!canUsePushNotifications) return 'unavailable';
  try {
    // Resolved the same lazy way ensurePushRegistered does: a stale dev client
    // without the native module must read as 'unavailable', not 'denied'.
    const Notifications = getNotifications();
    if (!Notifications) return 'unavailable';

    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    // iOS reports `undetermined` before the first ask and `denied` after a
    // refusal; Android before 13 grants implicitly. `canAskAgain` is what
    // separates "not asked yet" from "asked and refused".
    return canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function unregisterPushOnSignOut(): Promise<void> {
  const token = lastRegisteredToken;
  if (!token) return;
  try {
    await api.notifications.removeToken(token);
  } catch {
    // Best-effort; the periodic invalid-token cleanup on the server side
    // will eventually prune dead tokens if delete fails.
  }
  lastRegisteredToken = null;
  lastRegisteredLanguage = null;
}

/**
 * Fire a backend round-trip test push. Use from a "Send test notification"
 * button in settings. Returns the number of devices the server tried to
 * push to — `0` means nothing happened (no tokens registered).
 */
export async function sendPushTest(): Promise<number> {
  const r = await api.notifications.pushTest({});
  return r.sentTo;
}

/**
 * Deep-link on notification tap. Order reminders and status-change pushes carry
 * `data.orderId`; tapping one opens that order. Handles both a warm tap (app
 * running / backgrounded) and a cold start (app launched by the tap). Mount
 * once, inside the authed router context.
 */
/** Notification taps already acted on, for the life of the process. */
const handledTaps = new Set<string>();

export function useNotificationTapHandler(): void {
  const { mode, setMode } = useMode();
  useEffect(() => {
    if (!canUsePushNotifications) return;
    const N = getNotifications();
    if (!N) return;

    // /hub is the client tree, /(app) the tailor tree. Only one is mounted at a
    // time (see the role router).
    const treeFor = (m: 'tailor' | 'client') => (m === 'client' ? '/hub' : '/(app)');

    const routeTo = (data: unknown) => {
      const d = data as
        | {
            orderId?: unknown;
            entityType?: unknown;
            entityId?: unknown;
            recipientSide?: unknown;
          }
        | null
        | undefined;

      // A single account can be the tailor in one conversation and the customer
      // in another. The notification says which side the recipient is on, so we
      // route into THAT side's tree — and flip the app's mode to match — rather
      // than into whichever interface happens to be open. Without this, tapping
      // an enquiry-to-your-shop push while browsing as a customer would try to
      // open it in the client tree, where the thread doesn't exist. Falls back
      // to the current mode for pushes that carry no side (e.g. order reminders).
      const side = d?.recipientSide;
      const targetMode: 'tailor' | 'client' =
        side === 'tailor' || side === 'client' ? side : mode;
      const base = treeFor(targetMode);
      if (targetMode !== mode) setMode(targetMode);

      // Nudges open a place, not a record: the new-order form, the tailor's
      // designs, or the client's discovery feed.
      const screen = (d as { screen?: unknown } | null | undefined)?.screen;
      if (screen === 'new-order') {
        router.push('/(app)/new-order' as never);
        return;
      }
      if (screen === 'invoices') {
        router.push('/(app)/invoices' as never);
        return;
      }
      if (screen === 'messages') {
        router.push(`${base}/messages` as never);
        return;
      }
      if (screen === 'verification') {
        router.push('/(app)/verification' as never);
        return;
      }
      if (screen === 'tailor') {
        const tailorId = (d as { tailorId?: unknown } | null | undefined)?.tailorId;
        if (typeof tailorId === 'string' && tailorId) {
          router.push({ pathname: '/discover/tailor/[tailorId]', params: { tailorId } } as never);
        }
        return;
      }
      if (screen === 'works') {
        router.push('/(app)/works' as never);
        return;
      }
      if (screen === 'discover') {
        router.push('/discover' as never);
        return;
      }

      // entityType/entityId is the current shape and mirrors the inbox row, so
      // tapping a push and tapping its inbox entry land in the same place.
      const entityId = d?.entityId;
      const entityType = d?.entityType;
      if (typeof entityId === 'string' && entityId) {
        if (entityType === 'conversation') {
          router.push(`${base}/messages/${entityId}` as never);
          return;
        }
        // A reply from SeamFlow Support (plan step 2).
        if (entityType === 'support_ticket') {
          router.push(`${base}/support/${entityId}` as never);
          return;
        }
        // 'order' and 'invoice' both resolve to the order screen.
        router.push(`${base}/orders/${entityId}` as never);
        return;
      }

      // Legacy payload. Reminder and status pushes still send a bare orderId,
      // and notifications already sitting in a tray predate the new shape.
      const orderId = d?.orderId;
      if (typeof orderId === 'string' && orderId) {
        router.push(`${base}/orders/${orderId}` as never);
      }
    };

    // Each tap is routed ONCE. This effect re-runs whenever the mode changes —
    // and routing a tap can itself change the mode — and the "last response"
    // below is still the same old tap every time it is asked. Without this the
    // app would jump back to that notification's screen on every side switch.
    const routeOnce = (resp: { notification: { request: { identifier: string; content: { data?: unknown } } } }) => {
      const id = resp.notification.request.identifier;
      if (handledTaps.has(id)) return;
      handledTaps.add(id);
      routeTo(resp.notification.request.content.data);
    };

    // Cold start: app was opened by tapping a notification.
    N.getLastNotificationResponseAsync()
      .then((resp) => {
        if (resp) routeOnce(resp);
      })
      .catch(() => {});

    // Warm: tapped while the app was running or backgrounded.
    const sub = N.addNotificationResponseReceivedListener((resp) => {
      routeOnce(resp);
    });
    return () => sub.remove();
  }, [mode, setMode]);
}

function currentPlatform(): DevicePlatform {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return 'web';
}

function resolveProjectId(): string | undefined {
  // EAS injects this into expoConfig.extra.eas.projectId — that's the
  // canonical place for managed-credential push.
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    // Older runtime config (Expo Go) carries it under a different key.
    Constants.easConfig?.projectId ??
    undefined
  );
}

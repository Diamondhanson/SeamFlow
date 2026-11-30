import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { ScrollView } from '../../components/EdgeScroll';
import { Ionicons } from '@expo/vector-icons';
import { Text, Toggle, useAtelierTheme } from '@seamflow/ui';
import { Screen } from '../../components/Screen';
import { SkeletonForm } from '../../components/Skeleton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Button } from '../../components/Button';
import { TimezonePickerModal } from '../../components/TimezonePickerModal';
import { useFloatingScroll } from '../../lib/floating-scroll';
import { getPushPermissionState } from '../../lib/notifications';
import {
  useNotificationPreferences,
  useNotificationSettings,
  useUpdateNotificationPreferences,
  useUpdateNotificationSettings,
} from '../../lib/queries';
import type { NotificationType } from '@seamflow/schemas';
import { defaultNotificationPreferences } from '../../lib/notification-defaults';
import { spacing } from '../../lib/theme';
import { useTranslation } from '../../lib/i18n';
import { useMe } from '../../lib/queries';
import { useSetEmailConsent } from '../../lib/subscription';

const LEAD_OPTIONS = [7, 3, 2, 1, 0]; // days before due; label keys lead_<n>

/**
 * Inbox types a TAILOR can mute.
 *
 * Only types that can actually fire today are listed. A settings screen full of
 * switches for events that never happen teaches people the screen is fiction,
 * and it's the one place they'll come to when they DO want to turn something
 * off. Add an entry here the same commit you wire the emit() call.
 */
const MUTABLE_TYPES: NotificationType[] = [
  'enquiry.received',
  // Reminders. Each is listed only while SeamFlow has it switched on (the
  // server sends `availableNudges`), so nobody is offered a switch for a
  // reminder that cannot arrive.
  'nudge.invoice_missing',
  'nudge.unanswered_message',
  'nudge.balance_due',
  'nudge.weekly_summary',
  'nudge.inactive',
  'nudge.design_saved',
  'nudge.feed_upload',
  'nudge.verification',
];

const isReminder = (type: NotificationType) => type.startsWith('nudge.');

export default function NotificationPreferences() {
  // Mirrors the server's answer, flipped optimistically: a switch that waits
  // for a round trip feels broken on a slow connection.
  const me = useMe();
  const emailMut = useSetEmailConsent();
  const [emailConsent, setEmailConsent] = useState(true);
  useEffect(() => {
    const v = me.data?.profile?.subscriptionEmailsOptIn;
    if (typeof v === 'boolean') setEmailConsent(v);
  }, [me.data?.profile?.subscriptionEmailsOptIn]);

  const { t, language } = useTranslation();
  const { colors } = useAtelierTheme();
  const scroll = useFloatingScroll();
  const prefsQ = useNotificationPreferences();

  // Every switch below is moot if the OS is dropping the notifications, and
  // nothing told the tailor that. Read-only — opening a settings screen must
  // never raise a system permission dialog.
  const [pushBlocked, setPushBlocked] = useState(false);
  useEffect(() => {
    let alive = true;
    void getPushPermissionState().then((state) => {
      if (alive) setPushBlocked(state === 'denied');
    });
    return () => {
      alive = false;
    };
  }, []);
  const update = useUpdateNotificationPreferences();
  const [tzOpen, setTzOpen] = useState(false);
  const settingsQ = useNotificationSettings();
  const updateSettings = useUpdateNotificationSettings();
  const muted = settingsQ.data?.mutedTypes ?? [];

  /** Mutes are an opt-OUT list, so "on" means absent from it. */
  const setMuted = (type: NotificationType, enabled: boolean) => {
    const next = enabled ? muted.filter((m) => m !== type) : [...muted, type];
    updateSettings.mutate({ mutedTypes: next });
  };

  // Forgiving fallback: if the request failed and we have nothing cached, show
  // sensible defaults so the controls stay usable. Edits apply optimistically
  // and sync (or replay via the offline queue) when possible.
  const p = prefsQ.data ?? defaultNotificationPreferences(language);
  const offline = prefsQ.isError && !prefsQ.data;
  const loading = prefsQ.isLoading && !prefsQ.data;

  const toggleLead = (day: number) => {
    const next = p.leadDays.includes(day)
      ? p.leadDays.filter((d) => d !== day)
      : [...p.leadDays, day];
    update.mutate({ leadDays: next });
  };

  const shiftHour = (delta: number) => {
    const next = (p.reminderHour + delta + 24) % 24;
    update.mutate({ reminderHour: next });
  };

  return (
    <Screen bleed>
      <ScreenHeader title={t('settings.notifications')} />
      <ScrollView
        {...scroll}
        contentContainerStyle={{ paddingBottom: 96 }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <SkeletonForm fields={4} />
        ) : (
          <View>
            {pushBlocked ? (
              <View style={styles.notifError}>
                <Text variant="caption" tone="textMuted" style={{ flex: 1 }}>
                  {t('settings.notifBlocked')}
                </Text>
                <Button
                  label={t('misc.openSettings')}
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  onPress={() => void Linking.openSettings()}
                />
              </View>
            ) : null}

            {offline ? (
              <View style={styles.notifError}>
                <Text variant="caption" tone="textMuted" style={{ flex: 1 }}>
                  {t('settings.notifLoadError')}
                </Text>
                <Button
                  label={t('common.retry')}
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  onPress={() => prefsQ.refetch()}
                />
              </View>
            ) : null}

            <ToggleRow
              label={t('settings.dueReminders')}
              value={p.dueRemindersEnabled}
              onValueChange={(v) => update.mutate({ dueRemindersEnabled: v })}
            />

            {p.dueRemindersEnabled ? (
              <>
                <Text variant="bodySm" tone="textMuted" style={styles.notifHint}>
                  {t('settings.remindBefore')}
                </Text>
                <View style={styles.chipRow}>
                  {LEAD_OPTIONS.map((day) => {
                    const active = p.leadDays.includes(day);
                    return (
                      <Pressable
                        key={day}
                        onPress={() => toggleLead(day)}
                        style={[
                          styles.chip,
                          {
                            borderColor: active ? colors.primary : colors.hairline,
                            backgroundColor: active ? colors.primary : 'transparent',
                          },
                        ]}
                      >
                        <Text
                          variant="caption"
                          tone={active ? 'textOnPrimary' : 'textMuted'}
                        >
                          {t('settings.lead_' + day)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={[styles.timeRow, { borderTopColor: colors.hairline }]}>
                  <Text variant="body" tone="text">
                    {t('settings.reminderTime')}
                  </Text>
                  <View style={styles.stepper}>
                    <Pressable onPress={() => shiftHour(-1)} hitSlop={8} style={styles.stepBtn}>
                      <Ionicons name="remove" size={18} color={colors.text} />
                    </Pressable>
                    <Text variant="body" tone="text" style={styles.stepValue}>
                      {String(p.reminderHour).padStart(2, '0')}:00
                    </Text>
                    <Pressable onPress={() => shiftHour(1)} hitSlop={8} style={styles.stepBtn}>
                      <Ionicons name="add" size={18} color={colors.text} />
                    </Pressable>
                  </View>
                </View>
              </>
            ) : null}

            <ToggleRow
              label={t('settings.overdueReminders')}
              value={p.overdueEnabled}
              onValueChange={(v) => update.mutate({ overdueEnabled: v })}
            />
            <ToggleRow
              label={t('settings.statusUpdates')}
              value={p.statusChangeEnabled}
              onValueChange={(v) => update.mutate({ statusChangeEnabled: v })}
            />

            <Pressable
              style={[styles.timeRow, { borderTopColor: colors.hairline, marginTop: 0 }]}
              onPress={() => setTzOpen(true)}
            >
              <Text variant="body" tone="text">
                {t('settings.timezone')}
              </Text>
              <View style={styles.stepper}>
                <Text variant="bodySm" tone="textMuted" numberOfLines={1}>
                  {p.timezone ?? t('settings.timezoneAuto')}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </View>
            </Pressable>
          </View>
        )}

        {/* Inbox mutes. Separate card because these are a different thing from
            the reminder schedule above: that decides WHEN we nudge you about
            your own orders, this decides WHAT gets recorded in your inbox. */}
        <View style={[styles.card, { borderColor: colors.hairline }]}>
          <Text variant="label" tone="textMuted" style={styles.sectionLabel}>
            {t('notifications.inboxSection')}
          </Text>
          <Text variant="bodySm" tone="textMuted" style={styles.notifHint}>
            {t('notifications.inboxSectionHint')}
          </Text>
          {MUTABLE_TYPES.filter(
            (type) => !isReminder(type) || (settingsQ.data?.availableNudges ?? []).includes(type),
          ).map((type) => (
            <ToggleRow
              key={type}
              label={t(`notifications.type_${type.replace(/\./g, '_')}_label`)}
              value={!muted.includes(type)}
              onValueChange={(v) => setMuted(type, v)}
            />
          ))}
        </View>

        {/* Email consent. Separate from the push switches above on purpose:
            those are about orders, this is permission to write to someone
            about money, and on the store builds it is the only way we can
            tell them where to subscribe at all. */}
        <View style={styles.card}>
          <Text variant="label" tone="textMuted" style={styles.sectionLabel}>
            {t('billing.emailsTitle')}
          </Text>
          <Text variant="bodySm" tone="textMuted" style={styles.notifHint}>
            {t('billing.emailsHint')}
          </Text>
          <ToggleRow
            label={t('billing.emailsTitle')}
            value={emailConsent}
            onValueChange={(v) => {
              setEmailConsent(v);
              emailMut.mutate(v);
            }}
          />
        </View>
      </ScrollView>

      <TimezonePickerModal
        visible={tzOpen}
        current={p.timezone}
        onClose={() => setTzOpen(false)}
        onSelect={(tz) => {
          update.mutate({ timezone: tz });
          setTzOpen(false);
        }}
      />
    </Screen>
  );
}

function ToggleRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  const { colors } = useAtelierTheme();
  return (
    <View style={[styles.toggleRow, { borderTopColor: colors.hairline }]}>
      <Text variant="body" tone="text" style={styles.toggleLabel}>
        {label}
      </Text>
      <Toggle value={value} onValueChange={onValueChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.lg,
    marginTop: spacing.lg,
  },
  sectionLabel: { marginBottom: 2 },
  notifError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  notifHint: { marginTop: spacing.md, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: 9999,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    marginTop: spacing.md,
    borderTopWidth: 1,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBtn: { padding: 4 },
  stepValue: { minWidth: 56, textAlign: 'center', fontVariant: ['tabular-nums'] },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
  toggleLabel: { flex: 1, marginEnd: spacing.md },
});

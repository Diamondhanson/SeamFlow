import { useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type TextInput } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Button, Input, Text, useAtelierTheme, useKeyboardAppearance } from '@seamflow/ui';
import { Screen } from '../components/Screen';
import { PasswordInput } from '../components/PasswordInput';
import {
  APPLE_SIGN_IN_ENABLED,
  AppleCancelledError,
  EmailNotConfirmedError,
  GoogleCancelledError,
  useAuth,
} from '../lib/auth-context';
import { spacing } from '../lib/theme';
import { useDialog } from '../lib/dialog';
import { toUserMessage } from '../lib/error-message';
import { googleFailureCode } from '../lib/google-error';
import { useTranslation } from '../lib/i18n';
import { openLegal } from '../lib/legal-links';
import { postAuthHref, safeNext } from '../lib/auth-return';

type Mode = 'signIn' | 'signUp';

const MIN_PASSWORD_LEN = 8;

// Sign-in is the first screen migrated to Atelier primitives. Notable:
//   - `<Text variant="display">` for the wordmark — Fraunces 700/34/40.
//   - `<Input>` (Atelier) for email + password — floating label, hairline,
//     focus ring; replaces the flat slab Input from components/.
//   - `<Button>` (Atelier) for the actions — pill radius, spring-on-press.
// Behavior (signInWithPassword / signUpWithPassword / signInWithGoogle /
// EmailNotConfirmedError routing) is unchanged.
export default function SignIn() {
  const { signInWithPassword, signUpWithPassword, signInWithGoogle, signInWithApple } =
    useAuth();
  const theme = useAtelierTheme();
  const { t, language } = useTranslation();
  // Where the person was headed when something asked them to sign in. Passed on
  // through verification, and back to once they are in — see lib/auth-return.
  const params = useLocalSearchParams<{ next?: string }>();
  const next = safeNext(params.next);
  const nextQuery = next ? `&next=${encodeURIComponent(next)}` : '';
  // Never straight to the designer home: post-auth sends a shop owner to their
  // shop and everyone else back to the customer side.
  const finish = () => router.replace(postAuthHref(next) as Href);
  const dialog = useDialog();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [appleBusy, setAppleBusy] = useState(false);

  // ── Validation: slow to complain, fast to forgive ─────────────────────────
  //
  // A field says nothing while it is being typed for the first time — flagging
  // "invalid email" after someone has typed "d" is hostile. It speaks on BLUR
  // (they've finished, judging it is fair) or once submit has been attempted.
  // After that it re-validates live, so the error clears the instant it is
  // fixed rather than making them leave the field again to find out.
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [fullName, setFullName] = useState('');
  const keyboardAppearance = useKeyboardAppearance();
  const nameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const trimmedEmail = email.trim();
  // Deliberately loose. This catches "forgot the @", it does not try to prove
  // deliverability — only sending the code does that. Stricter patterns reject
  // real addresses (plus-addressing, long TLDs, non-Latin domains).
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

  // The length rule belongs to sign-UP only. Enforcing it on sign-in locks out
  // anyone whose existing password is shorter than today's minimum — Supabase's
  // own default is 6 — with no way to recover from this screen.
  const passwordTooShort = mode === 'signUp' && password.length < MIN_PASSWORD_LEN;

  const emailError = !trimmedEmail
    ? t('auth.emailRequired')
    : !isValidEmail
      ? t('auth.emailInvalid')
      : undefined;
  const passwordError = !password
    ? t('auth.passwordRequired')
    : passwordTooShort
      ? t('auth.passwordTooShort', { min: MIN_PASSWORD_LEN })
      : undefined;

  const showEmailError = (touched.email || submitAttempted) && emailError;
  const showPasswordError = (touched.password || submitAttempted) && passwordError;

  const onGoogle = async () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
      finish();
    } catch (err) {
      if (err instanceof GoogleCancelledError) return;
      // Say WHY, in a short code someone can read off a screenshot — the
      // generic message alone made this impossible to diagnose from a phone.
      await dialog.alert({
        title: t('auth.googleSignInFailed'),
        message: `${toUserMessage(err, t).message}\n\n${t('auth.errorCodeLine', {
          code: googleFailureCode(err),
        })}`,
        tone: 'error',
      });
    } finally {
      setGoogleBusy(false);
    }
  };

  const onApple = async () => {
    // Kept as a kill switch: flipping APPLE_SIGN_IN_ENABLED off in auth-context
    // hides the real flow behind a "coming soon" dialog without touching this
    // screen. Normally false only while Apple or Supabase is mid-configuration.
    if (!APPLE_SIGN_IN_ENABLED) {
      await dialog.alert({
        title: t('auth.appleComingSoonTitle'),
        message: t('auth.appleComingSoonMessage'),
      });
      return;
    }
    if (appleBusy) return;
    setAppleBusy(true);
    try {
      await signInWithApple();
      finish();
    } catch (err) {
      if (err instanceof AppleCancelledError) return;
      await dialog.error(err, { title: t('auth.appleSignInFailed') });
    } finally {
      setAppleBusy(false);
    }
  };

  const submit = async () => {
    setSubmitAttempted(true);
    // Focus the first offending field rather than just painting it red — on a
    // phone the bad field may well be scrolled out of view.
    if (mode === 'signUp' && !fullName.trim()) return nameRef.current?.focus();
    if (emailError) return emailRef.current?.focus();
    if (passwordError) return passwordRef.current?.focus();

    const normalisedEmail = trimmedEmail.toLowerCase();
    setSubmitting(true);
    try {
      if (mode === 'signIn') {
        await signInWithPassword(normalisedEmail, password);
        finish();
      } else {
        await signUpWithPassword(normalisedEmail, password, fullName);
        router.replace(`/verify-otp?email=${encodeURIComponent(normalisedEmail)}${nextQuery}` as Href);
      }
    } catch (err: unknown) {
      if (err instanceof EmailNotConfirmedError) {
        router.replace(`/verify-otp?email=${encodeURIComponent(err.email)}${nextQuery}` as Href);
        return;
      }
      const title = mode === 'signIn' ? t('auth.signInFailed') : t('auth.signUpFailed');
      await dialog.error(err, { title });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Image
          source={require('../assets/images/brand-mark.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="SeamFlow"
        />
        {/* The real wordmark artwork, not typeset text — light/dark variants
            keep "Seam" legible on either canvas ("Flow" is brand purple in
            both). */}
        <Image
          source={
            theme.mode === 'midnight'
              ? require('../assets/images/wordmark-dark.png')
              : require('../assets/images/wordmark-light.png')
          }
          style={styles.wordmark}
          resizeMode="contain"
          accessibilityLabel="SeamFlow"
        />
        <Text variant="bodySm" tone="textMuted" style={{ marginTop: 4 }}>
          {t('auth.tagline')}
        </Text>
      </View>

      <View
        style={[
          styles.tabs,
          { borderBottomColor: theme.colors.hairline },
        ]}
      >
        <Pressable
          style={[
            styles.tab,
            mode === 'signIn' && { borderBottomColor: theme.colors.primary },
          ]}
          onPress={() => {
            setMode('signIn');
            setSubmitAttempted(false);
          }}
        >
          <Text
            variant="label"
            tone={mode === 'signIn' ? 'text' : 'textMuted'}
          >
            {t('auth.signIn')}
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.tab,
            mode === 'signUp' && { borderBottomColor: theme.colors.primary },
          ]}
          onPress={() => {
            setMode('signUp');
            // The password rule differs per mode — drop any error raised under
            // the old one rather than showing a stale complaint.
            setSubmitAttempted(false);
          }}
        >
          <Text
            variant="label"
            tone={mode === 'signUp' ? 'text' : 'textMuted'}
          >
            {t('auth.createAccount')}
          </Text>
        </Pressable>
      </View>

      <Button
        label={googleBusy ? t('auth.openingGoogle') : t('auth.continueWithGoogle')}
        variant="secondary"
        onPress={onGoogle}
        loading={googleBusy}
        disabled={googleBusy || appleBusy || submitting}
      />

      {/*
        Apple Sign-In is iOS-only. App Store guideline 4.8 requires it there
        once you offer another third-party sign-in (we offer Google), but it is
        uncommon on Android and there is no native sheet for it.
      */}
      {Platform.OS === 'ios' && (
        <View style={styles.appleButton}>
          <Button
            label={appleBusy ? t('auth.openingApple') : t('auth.continueWithApple')}
            variant="secondary"
            onPress={onApple}
            loading={appleBusy}
            disabled={googleBusy || appleBusy || submitting}
          />
        </View>
      )}

      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: theme.colors.hairline }]} />
        <Text variant="caption" tone="textMuted" style={styles.dividerText}>
          {t('auth.orWithEmail')}
        </Text>
        <View style={[styles.dividerLine, { backgroundColor: theme.colors.hairline }]} />
      </View>

      {mode === 'signUp' ? (
        <Input
          ref={nameRef}
          label={t('auth.fullName')}
          value={fullName}
          onChangeText={setFullName}
          error={submitAttempted && !fullName.trim() ? t('auth.nameRequired') : undefined}
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
      ) : null}
      <Input
        ref={emailRef}
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
        error={showEmailError || undefined}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <PasswordInput
        ref={passwordRef}
        label={mode === 'signUp' ? t('auth.passwordWithMin', { min: MIN_PASSWORD_LEN }) : t('auth.password')}
        value={password}
        onChangeText={setPassword}
        onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
        error={showPasswordError || undefined}
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
      />

      {/*
        Never disabled for validation reasons — only while a request is in
        flight. A greyed-out button with no message is a dead end: people can't
        tell whether the app is broken or they are. Let them press it, then say
        what's wrong.
      */}
      <Button
        label={mode === 'signIn' ? t('auth.signIn') : t('auth.sendVerificationCode')}
        onPress={submit}
        loading={submitting}
        disabled={submitting || googleBusy || appleBusy}
      />

      {mode === 'signIn' ? (
        <Pressable
          onPress={() =>
            router.push(
              isValidEmail
                ? `/reset-password?email=${encodeURIComponent(email.trim().toLowerCase())}`
                : '/reset-password',
            )
          }
          hitSlop={8}
          style={{ marginTop: spacing.md }}
        >
          <Text variant="caption" tone="primary" style={{ textAlign: 'center' }}>
            {t('auth.forgotPassword')}
          </Text>
        </Pressable>
      ) : null}

      {mode === 'signUp' ? (
        <Text
          variant="caption"
          tone="textMuted"
          style={{ textAlign: 'center', marginTop: spacing.md }}
        >
          {t('auth.signUpHint')}
        </Text>
      ) : null}

      {/* The way out for someone who is not ready to sign in — and the only way
          back to browsing after signing out, which used to leave people here
          until they closed and reopened the app. */}
      <Pressable
        onPress={() => router.replace('/(client)/discover' as Href)}
        hitSlop={8}
        style={{ marginTop: spacing.lg }}
        accessibilityRole="button"
      >
        <Text variant="bodySm" tone="primary" style={{ textAlign: 'center' }}>
          {t('auth.browseAsGuest')}
        </Text>
      </Pressable>

      <Text
        variant="caption"
        tone="textMuted"
        style={{ textAlign: 'center', marginTop: spacing.xl }}
      >
        {t('auth.agreePrefix')}{' '}
        <Text variant="caption" tone="primary" onPress={() => openLegal('terms', language)}>
          {t('auth.termsWord')}
        </Text>{' '}
        {t('auth.agreeAnd')}{' '}
        <Text variant="caption" tone="primary" onPress={() => openLegal('privacy', language)}>
          {t('auth.privacyWord')}
        </Text>
        {t('auth.agreeSuffix')}
        {'\n'}
        {t('billing.signupNotice')}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 72,
    height: 72,
    marginBottom: spacing.md,
  },
  // Wordmark aspect ratio is 1201:186 (~6.45:1).
  wordmark: {
    width: 200,
    height: 31,
  },
  header: {
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  tabs: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  appleButton: {
    marginTop: spacing.sm,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { marginHorizontal: spacing.md },
});

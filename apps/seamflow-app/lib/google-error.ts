// ============================================================================
// A short, safe-to-show description of why a Google sign-in failed.
//
// The sign-in dialog used to say only "Something went wrong", which is all a
// tailor (and anyone helping them) had to go on — the real reason (Google
// refusing this build's signing key, Supabase rejecting the token, no network)
// stayed in a log nobody could read on a phone. This turns whatever was thrown
// into a code like `google 10` or `supabase 400 bad_id_token` that can be read
// out of a screenshot. No tokens, emails or account data are ever in it.
// ============================================================================

interface Coded {
  name?: unknown;
  code?: unknown;
  status?: unknown;
  message?: unknown;
}

const clip = (s: string, n = 80) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function googleFailureCode(err: unknown): string {
  const e = (err ?? {}) as Coded;
  const name = typeof e.name === 'string' ? e.name : '';
  const code = e.code != null ? String(e.code) : '';
  const status = e.status != null ? String(e.status) : '';
  const message = typeof e.message === 'string' ? clip(e.message.replace(/\s+/g, ' ')) : '';

  // supabase-js AuthError / AuthApiError: has a numeric `status` and a string `code`.
  if (name.startsWith('Auth')) {
    return ['supabase', status, code || message].filter(Boolean).join(' ');
  }
  // @react-native-google-signin errors carry a `code` (e.g. 10 = DEVELOPER_ERROR on Android).
  if (code) return ['google', code, message].filter(Boolean).join(' ');
  return [name || 'error', message].filter(Boolean).join(' ') || 'unknown';
}

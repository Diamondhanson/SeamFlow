'use client';

import { useState, useTransition } from 'react';
import { setNudge } from '../../../lib/nudge-actions';
import type { Reminder } from './catalogue';

/**
 * One reminder's switch.
 *
 * `locked` is the verification reminder while verification itself is hidden:
 * it cannot be switched on then (the API refuses too), and if it was on before
 * verification was hidden, it is shown as paused because the server will not
 * send it. It can always be switched off.
 */
export function ReminderSwitch({
  reminder,
  on: initial,
  locked,
  sent,
}: {
  reminder: Reminder;
  on: boolean;
  locked: boolean;
  sent: { week: number; total: number };
}) {
  const [pending, start] = useTransition();
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const flip = (next: boolean) => {
    const question = next
      ? `Turn ON “${reminder.title}”? ${reminder.who} start receiving it on the next run.`
      : `Turn OFF “${reminder.title}”? Nobody will receive it until you turn it back on.`;
    if (!confirm(question)) return;
    start(async () => {
      setError(null);
      try {
        const state = await setNudge(reminder.key, next);
        setOn(state.switches[reminder.key] === true);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  };

  const live = on && !locked;
  const status = live ? 'ON' : on && locked ? 'PAUSED: verification is off' : 'OFF';
  const canTurnOn = !locked;

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-medium text-ink">{reminder.title}</span>
          <span className={`text-xs font-medium ${live ? 'text-good' : 'text-muted'}`}>{status}</span>
          <span className="text-xs text-faint">
            {sent.week} sent this week · {sent.total} ever
          </span>
        </div>
        <p className="mt-1 text-xs text-muted">{reminder.when}</p>
        <p className="mt-1 text-xs italic text-faint">&ldquo;{reminder.example}&rdquo;</p>
        {locked && !on ? (
          <p className="mt-1 text-xs text-muted">
            Available once verification is switched on in Subscriptions.
          </p>
        ) : null}
        {error ? <p className="mt-1 text-xs text-bad">{error}</p> : null}
      </div>
      <button
        type="button"
        disabled={pending || (!on && !canTurnOn)}
        onClick={() => flip(!on)}
        className={`border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
          on ? 'border-rule text-ink hover:border-ink' : 'border-ink bg-ink text-paper hover:opacity-90'
        }`}
      >
        {pending ? 'Working…' : on ? 'Turn off' : 'Turn on'}
      </button>
    </div>
  );
}

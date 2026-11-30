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
  // The change waiting to be confirmed, if any. Confirmation is asked on the
  // page rather than with the browser's confirm(): after a few dialogs in a
  // row Chrome offers to block the site's dialogs, and from then on confirm()
  // silently answers "cancel" — the button looks fine and does nothing.
  const [asking, setAsking] = useState<boolean | null>(null);

  const apply = (next: boolean) => {
    setAsking(null);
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
      {asking === null ? (
        <button
          type="button"
          disabled={pending || (!on && !canTurnOn)}
          onClick={() => setAsking(!on)}
          className={`border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
            on ? 'border-rule text-ink hover:border-ink' : 'border-ink bg-ink text-paper hover:opacity-90'
          }`}
        >
          {pending ? 'Working…' : on ? 'Turn off' : 'Turn on'}
        </button>
      ) : (
        <div className="flex flex-col items-end gap-2">
          <span className="max-w-xs text-right text-xs text-muted">
            {asking
              ? `${reminder.who} start receiving this on the next run.`
              : 'Nobody receives this until you turn it back on.'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAsking(null)}
              className="border border-rule px-3 py-2 text-sm text-ink hover:border-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => apply(asking)}
              className="border border-ink bg-ink px-3 py-2 text-sm font-medium text-paper hover:opacity-90"
            >
              {asking ? 'Yes, turn on' : 'Yes, turn off'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { Note, PageHeader, Section } from '../../../components/primitives';
import { getNudgeState, type NudgeState } from '../../../lib/nudge-actions';
import { getReminderCounts } from '../../../lib/queries/reminders';
import { REMINDERS } from './catalogue';
import { ReminderSwitch } from './switch';

export const dynamic = 'force-dynamic';

/**
 * The reminder switches.
 *
 * Every reminder is off until it is switched on here, and switching one off
 * stops it on the scheduler's next run — no deploy, no app update. Whoever is
 * about to flip one sees exactly when it fires and what it says.
 */
export default async function RemindersPage() {
  let state: NudgeState | null = null;
  let error: string | null = null;
  try {
    state = await getNudgeState();
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }
  const counts = await getReminderCounts().catch(() => ({}) as Record<string, { week: number; total: number }>);
  const onCount = state ? REMINDERS.filter((r) => state!.switches[r.key] === true).length : 0;

  return (
    <>
      <PageHeader
        title="Reminders"
        lede="Push reminders that bring people back to the app. Each one is off until you switch it on, and stops within a minute of switching it off."
        right={state ? `${onCount} of ${REMINDERS.length} on` : undefined}
      />

      {error ? <p className="text-sm text-bad">Could not read the switches: {error}</p> : null}

      <Note>
        However many are on, a person gets at most one of these a day, in their own language, during the day. A
        reminder that is ignored 3 times in a row stops until they act again, and everyone can mute each one in the
        app&rsquo;s notification settings.
      </Note>

      {state
        ? (['Designers', 'Clients'] as const).map((who) => (
            <Section key={who} title={`To ${who.toLowerCase()}`}>
              <div className="divide-y divide-rule border-y border-rule bg-surface">
                {REMINDERS.filter((r) => r.who === who).map((r) => (
                  <div key={r.key} className="px-4 py-4">
                    <ReminderSwitch
                      reminder={r}
                      on={state!.switches[r.key] === true}
                      locked={r.key === 'verification' && !state!.verificationVisible}
                      sent={counts[r.key] ?? { week: 0, total: 0 }}
                    />
                  </div>
                ))}
              </div>
            </Section>
          ))
        : null}
    </>
  );
}

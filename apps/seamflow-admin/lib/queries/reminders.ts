// How many of each reminder went out, from the API's nudge_log ledger.
import { sql } from '../db';
import { n } from './shared';

export async function getReminderCounts(): Promise<Record<string, { week: number; total: number }>> {
  const rows = await sql<{ kind: string; week: string; total: string }[]>`
    select kind,
           count(*) filter (where sent_at > now() - interval '7 days') as week,
           count(*) as total
      from nudge_log
     group by kind
  `;
  return Object.fromEntries(rows.map((r) => [r.kind, { week: n(r.week), total: n(r.total) }]));
}

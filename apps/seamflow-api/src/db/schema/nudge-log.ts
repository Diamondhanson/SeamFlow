import { pgTable, uuid, text, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { users } from './users';

// Ledger for the "come back" nudges. One row per nudge sent; the unique
// (user, kind, ref_key) makes each one go out at most once. See migration
// 20261130120000 and notifications/nudges.service.ts.
export const nudgeLog = pgTable(
  'nudge_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    refKey: text('ref_key').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userKindRefUniq: unique('nudge_log_user_kind_ref_uniq').on(t.userId, t.kind, t.refKey),
    userKindSentIdx: index('nudge_log_user_kind_sent_idx').on(t.userId, t.kind, t.sentAt),
  }),
);

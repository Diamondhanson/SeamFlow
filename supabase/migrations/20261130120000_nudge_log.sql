-- ============================================================================
-- Ledger for the gentle "come back" nudges (see apps/seamflow-api/src/
-- notifications/nudges.service.ts).
--
-- One row per nudge actually sent. The unique (user_id, kind, ref_key) is what
-- makes a nudge go out at most once: ref_key is the order id for an
-- invoice reminder, and the local date for the periodic ones. The same rows
-- also give the caps — how long since the last one, and how many in a row were
-- ignored — so the rules need no other state.
--
-- Server-only, like order_reminder_log: RLS on, no policies, the API's service
-- connection is the only reader and writer.
-- ============================================================================

create table if not exists public.nudge_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  kind text not null,
  ref_key text not null,
  sent_at timestamptz not null default now(),
  constraint nudge_log_user_kind_ref_uniq unique (user_id, kind, ref_key)
);

create index if not exists nudge_log_user_kind_sent_idx
  on public.nudge_log (user_id, kind, sent_at desc);

alter table public.nudge_log enable row level security;

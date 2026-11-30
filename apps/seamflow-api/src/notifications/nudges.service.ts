import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { and, desc, eq, gt, gte, inArray, isNull, lt, max, ne, sql } from 'drizzle-orm';
import { NUDGE_TYPE, type NudgeKey } from '@seamflow/schemas';
import { CRON_TZ } from '../common/cron';
import { DbService } from '../db/db.service';
import {
  conversations,
  deviceTokens,
  feedPosts,
  invoices,
  notificationPreferences,
  nudgeLog,
  orderClaims,
  orders,
  savedDesigns,
  tailors,
  users,
  verificationRequests,
} from '../db/schema';
import { PlatformSettingsService } from '../subscriptions/platform-settings.service';
import { NotificationsService, type PushPayload } from './notifications.service';
import { nudgeMessage, type NudgeKind } from './nudge-templates';
import { hourInTimezone, resolveTimezone } from './timezones';

// ============================================================================
// Reminders ("nudges") — the pushes that bring people back to the app.
//
// FOUR GATES, checked in this order on every run:
//
//   1. THE DASHBOARD SWITCH  every reminder is OFF until SeamFlow turns it on
//                            in the ops dashboard, and off stops it at once.
//                            The verification reminder also needs verification
//                            itself to be visible (PlatformSettingsService).
//   2. SPACING               a person hears at most one periodic reminder a
//                            day, and each kind has its own minimum gap.
//   3. GIVING UP             after MAX_IGNORED reminders of a kind with no
//                            response, that kind goes quiet until they act.
//   4. MUTING                every kind is a NotificationType, so each person
//                            can turn it off in their settings; emit() checks.
//
// Timing is LOCAL for tailors (mid-morning in the timezone their order
// reminders already use, never at night). Clients have no timezone on file, so
// their reminders go out at 18:00 Douala time. Push only: none of these is a
// record anybody needs in their inbox.
//
// The ledger is nudge_log: one row per reminder sent, unique per
// (user, kind, ref_key) — both the dedupe and the memory for the caps.
// ============================================================================

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Local hour the once-a-day tailor reminders go out (after the 08:00 due reminders). */
const PERIODIC_HOUR = 11;
/** Local window for the event-driven tailor reminders (invoice, unanswered message). */
const DAYTIME = { from: 9, to: 19 };

const INVOICE_AFTER_MS = 3 * HOUR;
const INVOICE_UNTIL_MS = 48 * HOUR;
const UNANSWERED_AFTER_MS = 24 * HOUR;
const UNANSWERED_UNTIL_MS = 72 * HOUR;
const BALANCE_AFTER_MS = 3 * DAY;
const BALANCE_UNTIL_MS = 30 * DAY;
const INACTIVE_AFTER_MS = 7 * DAY;
const FIRST_ORDER_AFTER_MS = 2 * DAY;
const FEED_AFTER_MS = 14 * DAY;
const VERIFY_AFTER_MS = 3 * DAY;
const VERIFY_GAP_MS = 14 * DAY;
const DIGEST_GAP_MS = 3 * DAY;
const FITTING_AFTER_MS = 3 * DAY;
const FITTING_UNTIL_MS = 14 * DAY;
const REORDER_AFTER_MS = 180 * DAY;
const REORDER_UNTIL_MS = 187 * DAY;

/** Periodic reminders of one kind in a row, unanswered, before it goes quiet. */
const MAX_IGNORED = 3;
/** Invoice reminders to a shop that has never made an invoice, before we accept they don't use them. */
const MAX_INVOICE_UNUSED = 3;

/** Monday and Friday, as Intl's short English weekday names. */
const SUMMARY_DAY = 'Mon';
const SAVES_DAY = 'Fri';

/** Kinds that share the one-a-day cap for a tailor. */
const TAILOR_DAILY: NudgeKey[] = [
  'invoice_missing',
  'balance_due',
  'inactive',
  'feed_upload',
  'design_saved',
  'weekly_summary',
  'verification',
];
const CLIENT_DAILY: NudgeKey[] = ['new_designs', 'fitting_waiting', 'reorder'];

interface Shop {
  tailorId: string;
  userId: string;
  business: string;
  country: string;
  createdAt: Date;
  isVerified: boolean;
  timezone: string | null;
  language: string | null;
}

@Injectable()
export class NudgesService {
  private readonly logger = new Logger(NudgesService.name);

  constructor(
    private readonly dbService: DbService,
    private readonly notifications: NotificationsService,
    private readonly platform: PlatformSettingsService,
  ) {}

  // ══ Tailors: hourly, each rule gated on the tailor's local clock ══════════

  @Cron('20 * * * *', { timeZone: CRON_TZ })
  async runTailorNudges(now = new Date()): Promise<void> {
    if (!this.dbService.db) return;
    try {
      const on = new Set(await this.platform.nudgesOn());
      if (!TAILOR_DAILY.some((k) => on.has(k)) && !on.has('unanswered_message')) return;

      const local = (await this.activeShops()).map((s) => {
        const tz = resolveTimezone(s.timezone, s.country);
        return { s, hour: hourInTimezone(tz, now), weekday: weekdayIn(tz, now) };
      });

      const daytime = local
        .filter((x) => x.hour >= DAYTIME.from && x.hour <= DAYTIME.to)
        .map((x) => x.s);
      if (daytime.length && on.has('unanswered_message')) await this.unanswered(daytime, now);
      if (daytime.length && on.has('invoice_missing')) await this.invoiceMissing(daytime, now);

      const periodic = local.filter((x) => x.hour === PERIODIC_HOUR);
      if (periodic.length) await this.periodic(periodic, on, now);
    } catch (e) {
      this.logger.error(`Tailor reminders failed: ${String(e)}`);
    }
  }

  private async activeShops(): Promise<Shop[]> {
    return this.dbService.db
      .select({
        tailorId: tailors.id,
        userId: tailors.userId,
        business: tailors.businessName,
        country: tailors.countryCode,
        createdAt: tailors.createdAt,
        isVerified: tailors.isVerified,
        timezone: notificationPreferences.timezone,
        language: notificationPreferences.language,
      })
      .from(tailors)
      .innerJoin(users, eq(users.id, tailors.userId))
      .leftJoin(notificationPreferences, eq(notificationPreferences.tailorId, tailors.id))
      .where(and(isNull(users.deletedAt), isNull(users.suspendedAt)));
  }

  /** A client wrote 1–3 days ago and the last word is still theirs. Once a day per shop. */
  private async unanswered(shops: Shop[], now: Date): Promise<void> {
    const byTailor = new Map(shops.map((s) => [s.tailorId, s]));
    const waiting = await this.dbService.db
      .select({ id: conversations.id, tailorId: conversations.tailorId, at: conversations.lastMessageAt })
      .from(conversations)
      .where(
        and(
          inArray(conversations.tailorId, [...byTailor.keys()]),
          lt(conversations.lastMessageAt, ago(now, UNANSWERED_AFTER_MS)),
          gt(conversations.lastMessageAt, ago(now, UNANSWERED_UNTIL_MS)),
          sql`(select m.sender_type from messages m where m.conversation_id = ${conversations.id}
               order by m.created_at desc limit 1) = 'client'`,
        ),
      );

    for (const [tailorId, list] of groupBy(waiting, (w) => w.tailorId)) {
      const shop = byTailor.get(tailorId)!;
      await this.guard(`unanswered ${tailorId}`, async () => {
        if (await this.sentWithin(shop.userId, ['unanswered_message'], DAY - HOUR, now)) return;
        const claimed = await this.claimAll(shop.userId, 'unanswered_message', list, (c) => `${c.id}:${c.at?.toISOString()}`);
        if (!claimed.length) return;
        await this.send(shop.userId, 'unanswered_message', nudgeMessage('unanswered', shop.language, { business: shop.business }),
          claimed.length === 1
            ? { entityType: 'conversation', entityId: claimed[0].id, recipientSide: 'tailor' }
            : { screen: 'messages', recipientSide: 'tailor' });
      });
    }
  }

  /** An order made a few hours ago has no invoice. One push per shop per day. */
  private async invoiceMissing(shops: Shop[], now: Date): Promise<void> {
    const byTailor = new Map(shops.map((s) => [s.tailorId, s]));
    const candidates = await this.dbService.db
      .select({ id: orders.id, name: orders.orderName, tailorId: orders.tailorId })
      .from(orders)
      .leftJoin(invoices, eq(invoices.orderId, orders.id))
      .where(
        and(
          inArray(orders.tailorId, [...byTailor.keys()]),
          isNull(invoices.id),
          ne(orders.status, 'delivered'),
          lt(orders.createdAt, ago(now, INVOICE_AFTER_MS)),
          gt(orders.createdAt, ago(now, INVOICE_UNTIL_MS)),
        ),
      );

    for (const [tailorId, list] of groupBy(candidates, (c) => c.tailorId)) {
      const shop = byTailor.get(tailorId)!;
      await this.guard(`invoice ${tailorId}`, async () => {
        if (await this.sentWithin(shop.userId, TAILOR_DAILY, DAY - HOUR, now)) return;
        // A shop that never makes invoices has told us something. Stop asking.
        if ((await this.countSince(shop.userId, 'invoice_missing', new Date(0))) >= MAX_INVOICE_UNUSED) {
          const [{ n }] = await this.dbService.db
            .select({ n: sql<number>`count(*)::int` })
            .from(invoices)
            .where(eq(invoices.tailorId, tailorId));
          if (n === 0) return;
        }
        const claimed = await this.claimAll(shop.userId, 'invoice_missing', list, (o) => o.id);
        if (!claimed.length) return;
        const one = claimed.length === 1 ? claimed[0] : null;
        await this.send(
          shop.userId,
          'invoice_missing',
          nudgeMessage(one ? 'invoiceMissingOne' : 'invoiceMissingMany', shop.language, {
            business: shop.business,
            order: one?.name,
          }),
          one
            ? { entityType: 'order', entityId: one.id, recipientSide: 'tailor' }
            : { screen: 'invoices', recipientSide: 'tailor' },
        );
      });
    }
  }

  /**
   * The once-a-day slot. Tried in priority order; the first that has
   * something to say takes the slot and the rest wait for another day.
   */
  private async periodic(
    due: { s: Shop; weekday: string }[],
    on: Set<NudgeKey>,
    now: Date,
  ): Promise<void> {
    const ids = due.map((d) => d.s.tailorId);
    const lastOrder = await this.maxBy(orders, orders.tailorId, orders.createdAt, ids);
    const lastPost = await this.maxBy(feedPosts, feedPosts.tailorId, feedPosts.createdAt, ids, eq(feedPosts.status, 'published'));

    for (const { s: shop, weekday } of due) {
      await this.guard(`periodic ${shop.tailorId}`, async () => {
        if (await this.sentWithin(shop.userId, TAILOR_DAILY, DAY - HOUR, now)) return;
        const lo = lastOrder.get(shop.tailorId) ?? null;
        const rules: Array<[NudgeKey, () => Promise<boolean>]> = [
          ['weekly_summary', () => (weekday === SUMMARY_DAY ? this.weeklySummary(shop, now) : no())],
          ['balance_due', () => this.balanceDue(shop, now)],
          ['inactive', () => this.inactive(shop, lo, now)],
          ['design_saved', () => (weekday === SAVES_DAY ? this.designSaved(shop, now) : no())],
          ['feed_upload', () => (lo ? this.feedUpload(shop, lastPost.get(shop.tailorId) ?? null, now) : no())],
          ['verification', () => this.verification(shop, now)],
        ];
        for (const [key, rule] of rules) {
          if (on.has(key) && (await rule())) return;
        }
      });
    }
  }

  private async weeklySummary(shop: Shop, now: Date): Promise<boolean> {
    const [{ due }] = await this.dbService.db
      .select({ due: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.tailorId, shop.tailorId),
          ne(orders.status, 'delivered'),
          gte(orders.dateDelivery, now),
          lt(orders.dateDelivery, new Date(now.getTime() + 7 * DAY)),
        ),
      );
    const [{ unpaid }] = await this.dbService.db
      .select({ unpaid: sql<number>`count(*)::int` })
      .from(invoices)
      .where(and(eq(invoices.tailorId, shop.tailorId), gt(invoices.total, invoices.deposit)));
    if (due + unpaid === 0) return false;
    if (!(await this.claim(shop.userId, 'weekly_summary', isoWeek(now)))) return false;
    await this.send(shop.userId, 'weekly_summary',
      nudgeMessage('weeklySummary', shop.language, { business: shop.business, due, unpaid }),
      { recipientSide: 'tailor' });
    return true;
  }

  /** Delivered 3–30 days ago with money still owed. One order at a time. */
  private async balanceDue(shop: Shop, now: Date): Promise<boolean> {
    const owed = await this.dbService.db
      .select({ id: orders.id, name: orders.orderName })
      .from(orders)
      .innerJoin(invoices, eq(invoices.orderId, orders.id))
      .where(
        and(
          eq(orders.tailorId, shop.tailorId),
          eq(orders.status, 'delivered'),
          gt(invoices.total, invoices.deposit),
          sql`(select max(e.created_at) from order_events e
               where e.order_id = ${orders.id} and e.to_status = 'delivered')
              between ${ago(now, BALANCE_UNTIL_MS)} and ${ago(now, BALANCE_AFTER_MS)}`,
        ),
      );
    for (const o of owed) {
      if (!(await this.claim(shop.userId, 'balance_due', o.id))) continue;
      await this.send(shop.userId, 'balance_due',
        nudgeMessage('balanceDue', shop.language, { order: o.name }),
        { entityType: 'order', entityId: o.id, recipientSide: 'tailor' });
      return true;
    }
    return false;
  }

  private async inactive(shop: Shop, lastOrder: Date | null, now: Date): Promise<boolean> {
    const since = lastOrder ?? shop.createdAt;
    if (now.getTime() - since.getTime() < (lastOrder ? INACTIVE_AFTER_MS : FIRST_ORDER_AFTER_MS)) return false;
    if (!(await this.mayNudge(shop.userId, 'inactive', since, INACTIVE_AFTER_MS, now))) return false;
    if (!(await this.claim(shop.userId, 'inactive', dayKey(now)))) return false;
    await this.send(shop.userId, 'inactive',
      nudgeMessage(lastOrder ? 'inactive' : 'firstOrder', shop.language, { business: shop.business }),
      { screen: 'new-order', recipientSide: 'tailor' });
    return true;
  }

  /** Someone other than the tailor saved one of their designs this week. */
  private async designSaved(shop: Shop, now: Date): Promise<boolean> {
    const [{ n }] = await this.dbService.db
      .select({ n: sql<number>`count(*)::int` })
      .from(savedDesigns)
      .innerJoin(feedPosts, eq(feedPosts.id, savedDesigns.feedPostId))
      .where(
        and(
          eq(feedPosts.tailorId, shop.tailorId),
          ne(savedDesigns.userId, shop.userId),
          gt(savedDesigns.createdAt, ago(now, 7 * DAY)),
        ),
      );
    if (n === 0) return false;
    if (!(await this.claim(shop.userId, 'design_saved', isoWeek(now)))) return false;
    await this.send(shop.userId, 'design_saved',
      nudgeMessage('designSaved', shop.language, { business: shop.business }),
      { screen: 'works', recipientSide: 'tailor' });
    return true;
  }

  private async feedUpload(shop: Shop, lastPost: Date | null, now: Date): Promise<boolean> {
    const since = lastPost ?? shop.createdAt;
    if (now.getTime() - since.getTime() < FEED_AFTER_MS) return false;
    if (!(await this.mayNudge(shop.userId, 'feed_upload', since, FEED_AFTER_MS, now))) return false;
    if (!(await this.claim(shop.userId, 'feed_upload', dayKey(now)))) return false;
    await this.send(shop.userId, 'feed_upload',
      nudgeMessage('feedUpload', shop.language, { business: shop.business }),
      { screen: 'works', recipientSide: 'tailor' });
    return true;
  }

  /**
   * Not verified and never asked. Anyone with a request of any status already
   * knows about verification — a rejection has its own reason and next step.
   */
  private async verification(shop: Shop, now: Date): Promise<boolean> {
    if (shop.isVerified) return false;
    if (now.getTime() - shop.createdAt.getTime() < VERIFY_AFTER_MS) return false;
    const [asked] = await this.dbService.db
      .select({ id: verificationRequests.id })
      .from(verificationRequests)
      .where(eq(verificationRequests.tailorId, shop.tailorId))
      .limit(1);
    if (asked) return false;
    if (!(await this.mayNudge(shop.userId, 'verification', shop.createdAt, VERIFY_GAP_MS, now))) return false;
    if (!(await this.claim(shop.userId, 'verification', dayKey(now)))) return false;
    await this.send(shop.userId, 'verification',
      nudgeMessage('verification', shop.language, { business: shop.business }),
      { screen: 'verification', recipientSide: 'tailor' });
    return true;
  }

  // ══ Clients: once a day, 17:00 UTC (18:00 in Douala) ══════════════════════

  @Cron('0 17 * * *', { timeZone: CRON_TZ })
  async runClientNudges(now = new Date()): Promise<void> {
    if (!this.dbService.db) return;
    try {
      const on = new Set(await this.platform.nudgesOn());
      if (!CLIENT_DAILY.some((k) => on.has(k))) return;

      // Customers with a phone we can reach, and when they last opened the app.
      // A designer browsing as a customer is reached through the tailor
      // reminders instead, so role is the filter.
      const people = await this.dbService.db
        .select({ userId: users.id, lastSeen: max(deviceTokens.lastSeenAt) })
        .from(users)
        .innerJoin(deviceTokens, eq(deviceTokens.userId, users.id))
        .where(and(eq(users.role, 'client'), isNull(users.deletedAt), isNull(users.suspendedAt)))
        .groupBy(users.id);
      if (!people.length) return;
      const langs = await this.notifications.deviceLanguages(people.map((p) => p.userId));

      const freshDesigns = on.has('new_designs')
        ? (
            await this.dbService.db
              .select({ n: sql<number>`count(*)::int` })
              .from(feedPosts)
              .where(and(eq(feedPosts.status, 'published'), gte(feedPosts.createdAt, ago(now, DIGEST_GAP_MS))))
          )[0].n
        : 0;

      for (const p of people) {
        await this.guard(`client ${p.userId}`, async () => {
          if (await this.sentWithin(p.userId, CLIENT_DAILY, DAY - HOUR, now)) return;
          const lang = langs.get(p.userId);
          if (on.has('fitting_waiting') && (await this.fittingWaiting(p.userId, lang, now))) return;
          if (on.has('reorder') && (await this.reorder(p.userId, lang, now))) return;
          if (on.has('new_designs') && freshDesigns > 0) {
            await this.newDesigns(p.userId, p.lastSeen ?? new Date(0), lang, now);
          }
        });
      }
    } catch (e) {
      this.logger.error(`Client reminders failed: ${String(e)}`);
    }
  }

  /** Their claimed order has been ready for fitting for 3–14 days. */
  private async fittingWaiting(userId: string, lang: string | undefined, now: Date): Promise<boolean> {
    const ready = await this.dbService.db
      .select({ id: orders.id, name: orders.orderName, tailor: tailors.businessName })
      .from(orderClaims)
      .innerJoin(orders, eq(orders.id, orderClaims.orderId))
      .innerJoin(tailors, eq(tailors.id, orders.tailorId))
      .where(
        and(
          eq(orderClaims.userId, userId),
          eq(orders.status, 'testing'),
          sql`(select max(e.created_at) from order_events e
               where e.order_id = ${orders.id} and e.to_status = 'testing')
              between ${ago(now, FITTING_UNTIL_MS)} and ${ago(now, FITTING_AFTER_MS)}`,
        ),
      );
    for (const o of ready) {
      if (!(await this.claim(userId, 'fitting_waiting', o.id))) continue;
      await this.send(userId, 'fitting_waiting',
        nudgeMessage('fittingWaiting', lang, { order: o.name, tailor: o.tailor }),
        { entityType: 'order', entityId: o.id, recipientSide: 'client' });
      return true;
    }
    return false;
  }

  /** Six months since an outfit was delivered: the same tailor still has their measurements. */
  private async reorder(userId: string, lang: string | undefined, now: Date): Promise<boolean> {
    const past = await this.dbService.db
      .select({ id: orders.id, tailorId: tailors.id, tailor: tailors.businessName })
      .from(orderClaims)
      .innerJoin(orders, eq(orders.id, orderClaims.orderId))
      .innerJoin(tailors, eq(tailors.id, orders.tailorId))
      .where(
        and(
          eq(orderClaims.userId, userId),
          eq(orders.status, 'delivered'),
          sql`(select max(e.created_at) from order_events e
               where e.order_id = ${orders.id} and e.to_status = 'delivered')
              between ${ago(now, REORDER_UNTIL_MS)} and ${ago(now, REORDER_AFTER_MS)}`,
        ),
      );
    for (const o of past) {
      if (!(await this.claim(userId, 'reorder', o.id))) continue;
      await this.send(userId, 'reorder',
        nudgeMessage('reorder', lang, { tailor: o.tailor }),
        { screen: 'tailor', tailorId: o.tailorId, recipientSide: 'client' });
      return true;
    }
    return false;
  }

  /** New designs since the last digest this person got, at most every 3 days. */
  private async newDesigns(userId: string, lastSeen: Date, lang: string | undefined, now: Date): Promise<void> {
    if (!(await this.mayNudge(userId, 'new_designs', lastSeen, DIGEST_GAP_MS, now))) return;
    const [last] = await this.lastSent(userId, 'new_designs');
    if (last) {
      const [{ fresh }] = await this.dbService.db
        .select({ fresh: sql<number>`count(*)::int` })
        .from(feedPosts)
        .where(and(eq(feedPosts.status, 'published'), gt(feedPosts.createdAt, last.sentAt)));
      if (fresh === 0) return;
    }
    if (!(await this.claim(userId, 'new_designs', dayKey(now)))) return;
    await this.send(userId, 'new_designs', nudgeMessage('newDesigns', lang),
      { screen: 'discover', recipientSide: 'client' });
  }

  // ══ Plumbing ══════════════════════════════════════════════════════════════

  private async send(
    userId: string,
    key: NudgeKey,
    msg: { title: string; body: string },
    data: PushPayload['data'],
  ): Promise<void> {
    await this.notifications.emit(userId, {
      type: NUDGE_TYPE[key],
      persist: false,
      push: { ...msg, data },
    });
  }

  /** One person's failure must never stop the run for everyone else. */
  private async guard(label: string, fn: () => Promise<void>): Promise<void> {
    try {
      await fn();
    } catch (e) {
      this.logger.warn(`Reminder ${label} failed: ${String(e)}`);
    }
  }

  private async maxBy(
    table: typeof orders | typeof feedPosts,
    key: typeof orders.tailorId | typeof feedPosts.tailorId,
    at: typeof orders.createdAt | typeof feedPosts.createdAt,
    ids: string[],
    extra?: ReturnType<typeof eq>,
  ): Promise<Map<string, Date | null>> {
    const rows = await this.dbService.db
      .select({ id: key, last: max(at) })
      .from(table)
      .where(extra ? and(inArray(key, ids), extra) : inArray(key, ids))
      .groupBy(key);
    return new Map(rows.map((r) => [r.id, r.last]));
  }

  /**
   * Spacing + giving up, for one kind. `activeSince` is the person's last
   * response (an order, a post, opening the app); reminders sent before it
   * don't count against them.
   */
  private async mayNudge(userId: string, kind: NudgeKey, activeSince: Date, gapMs: number, now: Date) {
    const [last] = await this.lastSent(userId, kind);
    if (last && now.getTime() - last.sentAt.getTime() < gapMs) return false;
    return (await this.countSince(userId, kind, activeSince)) < MAX_IGNORED;
  }

  private lastSent(userId: string, kind: NudgeKey) {
    return this.dbService.db
      .select({ sentAt: nudgeLog.sentAt })
      .from(nudgeLog)
      .where(and(eq(nudgeLog.userId, userId), eq(nudgeLog.kind, kind)))
      .orderBy(desc(nudgeLog.sentAt))
      .limit(1);
  }

  private async countSince(userId: string, kind: NudgeKey, since: Date): Promise<number> {
    const [{ n }] = await this.dbService.db
      .select({ n: sql<number>`count(*)::int` })
      .from(nudgeLog)
      .where(and(eq(nudgeLog.userId, userId), eq(nudgeLog.kind, kind), gt(nudgeLog.sentAt, since)));
    return n;
  }

  private async sentWithin(userId: string, kinds: NudgeKey[], ms: number, now: Date): Promise<boolean> {
    const rows = await this.dbService.db
      .select({ id: nudgeLog.id })
      .from(nudgeLog)
      .where(and(eq(nudgeLog.userId, userId), inArray(nudgeLog.kind, kinds), gt(nudgeLog.sentAt, ago(now, ms))))
      .limit(1);
    return rows.length > 0;
  }

  /** Reserve a reminder. True only for the writer that inserted the row. */
  private async claim(userId: string, kind: NudgeKey, refKey: string): Promise<boolean> {
    const inserted = await this.dbService.db
      .insert(nudgeLog)
      .values({ userId, kind, refKey })
      .onConflictDoNothing()
      .returning({ id: nudgeLog.id });
    return inserted.length > 0;
  }

  private async claimAll<T>(userId: string, kind: NudgeKey, items: T[], ref: (t: T) => string): Promise<T[]> {
    const out: T[] = [];
    for (const it of items) if (await this.claim(userId, kind, ref(it))) out.push(it);
    return out;
  }
}

const no = async () => false;

function ago(now: Date, ms: number): Date {
  return new Date(now.getTime() - ms);
}

function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const it of items) out.set(key(it), [...(out.get(key(it)) ?? []), it]);
  return out;
}

/** UTC calendar date, the ledger key for once-a-day reminders. */
function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** ISO week ("2026-W49"), the ledger key for once-a-week reminders. */
export function isoWeek(now: Date): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Short English weekday ("Mon") in a timezone. */
export function weekdayIn(tz: string, now: Date): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(now);
}

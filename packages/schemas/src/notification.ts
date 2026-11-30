import { z } from 'zod';

/**
 * The notification inbox — shared by both apps.
 *
 * Note what the wire format does NOT carry: a rendered title or body. The API
 * sends `type` + `params` and each app renders `t('notifications.' + type,
 * params)`. That keeps EN/FR parity (which a lint guard enforces here) and lets
 * a notification re-render correctly after the thing it describes is renamed.
 */

/**
 * Every notification type, in one place.
 *
 * Adding one means: a case here, an `en` + `fr` key in BOTH apps' locale files,
 * and a call to `notifications.emit(...)`. Keeping the union closed is what
 * makes a missing translation a compile/lint error instead of a blank row in
 * someone's inbox.
 *
 * Deliberately absent — these are pushed but never stored:
 *   chat.message   the conversation list is already their inbox
 *   order.due      a STATE, already a chip on the orders list
 */
export const NotificationTypeSchema = z.enum([
  // ── to the client ────────────────────────────────────────────────────────
  'quote.received',
  'invoice.issued',
  'payment.confirmed',
  'order.ready_for_fitting',
  'order.ready_for_pickup',
  'order.delivered',
  'order.delivery_date_moved',
  'order.cancelled_by_tailor',

  // ── to the tailor ────────────────────────────────────────────────────────
  'enquiry.received',
  'quote.accepted',
  'quote.declined',
  'payment.received',
  'order.claimed',

  // ── either side ──────────────────────────────────────────────────────────
  'security.new_device',
  'security.phone_verified',
  'moderation.outcome',

  // Requests & offers (appendix H). A tailor who writes a considered offer and
  // hears nothing back stops answering the board, so the DECLINE is notified
  // as deliberately as the win.
  'request.matched',
  'offer.received',
  'offer.accepted',
  'offer.declined',

  // Help & Support: SeamFlow answered a ticket. Push only — the ticket is the
  // record, like a chat message.
  'support.replied',

  // Subscriptions: the trial or paid time is about to run out, and the moment
  // it does some features stop. Push only — the plans screen is the record.
  'subscription.expiring',

  // Verification (appendix J). Both are persisted and neither is pushed: the
  // screen they open says far more than a tray line can, and a rejection in
  // particular has to arrive with its reason attached rather than as a buzz
  // that says "bad news, look inside".
  'verification.approved',
  'verification.rejected',

  // Gentle nudges (push only, never stored). Each one is muteable from the
  // notification settings, capped, and stops on its own if it is ignored —
  // see the API's nudges.service for the rules.
  'nudge.invoice_missing',
  'nudge.inactive',
  'nudge.feed_upload',
  'nudge.balance_due',
  'nudge.unanswered_message',
  'nudge.design_saved',
  'nudge.weekly_summary',
  'nudge.verification',
  'feed.new_designs',
  'nudge.fitting_waiting',
  'nudge.reorder',
]);
export type NotificationType = z.infer<typeof NotificationTypeSchema>;

/** What a notification points at, for deep-linking on tap. */
export const NotificationEntityTypeSchema = z.enum([
  'order',
  'conversation',
  'request',
  'offer',
  'invoice',
  'support_ticket',
  'verification_request',
]);
export type NotificationEntityType = z.infer<typeof NotificationEntityTypeSchema>;

export const NotificationSchema = z.object({
  id: z.string().uuid(),
  type: NotificationTypeSchema,
  /**
   * Interpolation values for the translated string.
   *
   * Carries a DISPLAY SNAPSHOT (e.g. the order name as it read when the event
   * happened) so the row still reads sensibly after the entity is deleted —
   * only the tap target goes away, not the text.
   *
   * Strings and numbers only. A boolean interpolates to "true"/"false", which
   * is never the right thing to show in either language — if a notification
   * varies by a flag, that's two `type`s, not one type with a boolean.
   */
  params: z.record(z.union([z.string(), z.number()])),
  entityType: NotificationEntityTypeSchema.nullable(),
  entityId: z.string().uuid().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type Notification = z.infer<typeof NotificationSchema>;

export const NotificationPageSchema = z.object({
  items: z.array(NotificationSchema),
  nextCursor: z.string().nullable(),
  /** Unread total, so the badge doesn't need a second round trip. */
  unreadCount: z.number().int().nonnegative(),
});
export type NotificationPage = z.infer<typeof NotificationPageSchema>;

export const NotificationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});
export type NotificationQuery = z.infer<typeof NotificationQuerySchema>;

export const NotificationSettingsSchema = z.object({
  /** Opt-OUT list, so new types ship live without a backfill. */
  mutedTypes: z.array(NotificationTypeSchema),
  /**
   * Read-only, server to app: the reminder types SeamFlow has switched on from
   * the ops dashboard right now. The app only offers a mute switch for these —
   * a switch for a reminder that can never arrive is a switch that lies.
   * Ignored when sent back.
   */
  availableNudges: z.array(NotificationTypeSchema).optional(),
});
export type NotificationSettings = z.infer<typeof NotificationSettingsSchema>;

// ============================================================================
// Reminders ("nudges") and the ops-dashboard switch behind each one.
//
// Every reminder is OFF until someone at SeamFlow turns it on from the
// dashboard, and turning one off stops it at once — the server checks the
// switch on every run. `verification` additionally needs the platform
// verification switch to be on: there is no point inviting tailors to a flow
// that is hidden from them.
// ============================================================================

export const NUDGE_KEYS = [
  // to the tailor
  'invoice_missing',
  'inactive',
  'feed_upload',
  'balance_due',
  'unanswered_message',
  'design_saved',
  'weekly_summary',
  'verification',
  // to the client
  'new_designs',
  'fitting_waiting',
  'reorder',
] as const;
export const NudgeKeySchema = z.enum(NUDGE_KEYS);
export type NudgeKey = z.infer<typeof NudgeKeySchema>;

/** The NotificationType each reminder is sent (and muted) as. */
export const NUDGE_TYPE: Record<NudgeKey, NotificationType> = {
  invoice_missing: 'nudge.invoice_missing',
  inactive: 'nudge.inactive',
  feed_upload: 'nudge.feed_upload',
  balance_due: 'nudge.balance_due',
  unanswered_message: 'nudge.unanswered_message',
  design_saved: 'nudge.design_saved',
  weekly_summary: 'nudge.weekly_summary',
  verification: 'nudge.verification',
  new_designs: 'feed.new_designs',
  fitting_waiting: 'nudge.fitting_waiting',
  reorder: 'nudge.reorder',
};

/** Stored switch state. A key that is absent is OFF. */
export const NudgeSwitchesSchema = z.record(NudgeKeySchema, z.boolean());
export type NudgeSwitches = Partial<Record<NudgeKey, boolean>>;

export const SetNudgeSwitchSchema = z.object({ key: NudgeKeySchema, on: z.boolean() }).strict();
export type SetNudgeSwitch = z.infer<typeof SetNudgeSwitchSchema>;

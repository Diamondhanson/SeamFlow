// The reminders, as staff see them. Keys must match NUDGE_KEYS in
// packages/schemas/src/notification.ts (the API rejects anything else).
export interface Reminder {
  key: string;
  title: string;
  who: 'Designers' | 'Clients';
  when: string;
  example: string;
}

export const REMINDERS: Reminder[] = [
  {
    key: 'invoice_missing',
    title: 'Invoice missing',
    who: 'Designers',
    when: 'An order made 3 to 48 hours ago has no invoice. Daytime only, at most one a day.',
    example: 'No invoice yet for this order. Create one so you and your client both know what has been paid.',
  },
  {
    key: 'unanswered_message',
    title: 'Client waiting for a reply',
    who: 'Designers',
    when: 'A client wrote 1 to 3 days ago and the last message is still theirs. At most one a day.',
    example: 'A client is waiting for your reply. Answering quickly is how new clients become regulars.',
  },
  {
    key: 'balance_due',
    title: 'Balance still owed',
    who: 'Designers',
    when: 'An order was delivered 3 to 30 days ago and its invoice is not fully paid. One order at a time.',
    example: 'This order was delivered and part of the payment is still open. A quick word with your client keeps your money in order.',
  },
  {
    key: 'weekly_summary',
    title: 'Monday summary',
    who: 'Designers',
    when: 'Monday mid-morning, only if something is due this week or an invoice is unpaid.',
    example: 'Due this week: 4 · Unpaid invoices: 2',
  },
  {
    key: 'inactive',
    title: 'Quiet shop',
    who: 'Designers',
    when: 'No new order for 7 days (2 days for a brand-new account). Stops after 3 ignored.',
    example: 'It has been a while since your last order. Add the next one to SeamFlow and we will remind you before it is due.',
  },
  {
    key: 'design_saved',
    title: 'Your designs were saved',
    who: 'Designers',
    when: 'Friday mid-morning, if anyone saved one of their feed designs that week.',
    example: 'Clients saved your designs this week. Post another one while they are looking.',
  },
  {
    key: 'feed_upload',
    title: 'Post a design',
    who: 'Designers',
    when: 'Nothing posted to the feed for 14 days, for shops that take orders. Stops after 3 ignored.',
    example: 'Show off your latest work. Post a design to the feed so new clients can find you.',
  },
  {
    key: 'verification',
    title: 'Get verified',
    who: 'Designers',
    when: 'Not verified and never applied, 3+ days after joining. Every 14 days, stops after 3 ignored.',
    example: 'Get the verified mark on your shop. Clients trust verified tailors more, and it only takes a few minutes.',
  },
  {
    key: 'new_designs',
    title: 'New designs on the feed',
    who: 'Clients',
    when: '18:00 Douala time, at most every 3 days, only when new designs were posted since their last one.',
    example: 'Fresh designs from tailors just landed. Find a style for your next outfit.',
  },
  {
    key: 'fitting_waiting',
    title: 'Outfit ready for fitting',
    who: 'Clients',
    when: 'Their order has been ready for fitting for 3 to 14 days.',
    example: 'Your outfit is ready for fitting. Visit Ama Couture when you can.',
  },
  {
    key: 'reorder',
    title: 'Order again',
    who: 'Clients',
    when: 'Six months after an outfit was delivered. Once per order.',
    example: 'Planning your next outfit? Ama Couture still has your measurements.',
  },
];

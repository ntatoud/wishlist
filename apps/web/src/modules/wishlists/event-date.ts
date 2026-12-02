import { DateTime } from "effect";

/**
 * Whether an event date (`YYYY-MM-DD`) has passed: it is before today in UTC,
 * the rule by which the server marks a listed Wishlist `isPast`. One dated
 * today is upcoming.
 */
export const hasPassed = (eventDate: string): boolean =>
  eventDate < DateTime.formatIsoDateUtc(DateTime.nowUnsafe());

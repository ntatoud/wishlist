import { Schema, SchemaTransformation } from "effect";

import { validationMessage } from "#/validation-message.ts";

export const NAME_MAX_LENGTH = 100;

export const DEFAULT_CURRENCY = "EUR";

/**
 * The ISO 4217 codes the runtime knows, from its ICU data: the server and the
 * browser accept the same ones, and the form lists them.
 */
export const CURRENCIES: readonly string[] = Intl.supportedValuesOf("currency");

const knownCurrencies = new Set(CURRENCIES);

/** The name of a Wishlist: trimmed, 1 to 100 characters. */
export const WishlistName = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim())
).check(
  Schema.isNonEmpty(validationMessage("validation_wishlist_name_required")),
  Schema.isMaxLength(
    NAME_MAX_LENGTH,
    validationMessage("validation_wishlist_name_too_long", {
      max: NAME_MAX_LENGTH,
    })
  ),
  // Postgres refuses a NUL in `text`: refused here, it answers 400, not 500.
  Schema.makeFilter(
    (value: string) => !value.includes("\u0000"),
    validationMessage("validation_wishlist_name_forbidden_character")
  )
);

/**
 * The currency of a Wishlist's prices, an ISO 4217 code. Changing it relabels
 * the prices, never converts them.
 */
export const Currency = Schema.String.check(
  Schema.makeFilter(
    (value: string) => knownCurrencies.has(value),
    validationMessage("validation_currency_invalid")
  )
);

// Four digits of year from 0001, a month and a day: Postgres has no year 0.
const CALENDAR_DATE = /^(?!0000)\d{4}-\d{2}-\d{2}$/u;

// The regex lets `2026-02-30` through; a day past the month's end rolls the
// Date over to another day, so it no longer prints as `value`.
const isCalendarDate = (value: string): boolean => {
  if (!CALENDAR_DATE.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/**
 * The event date of a Wishlist: a calendar date, `YYYY-MM-DD`, with no time or
 * time zone. For information only: nothing happens on or after it.
 */
export const EventDate = Schema.String.check(
  Schema.makeFilter(
    isCalendarDate,
    validationMessage("validation_event_date_invalid")
  )
);

export class Wishlist extends Schema.Class<
  Wishlist,
  { readonly brand: unique symbol }
>("Wishlist")({
  createdAt: Schema.DateTimeUtcFromDate,
  currency: Schema.String,
  /** `YYYY-MM-DD`, or `null` when unset. */
  eventDate: Schema.NullOr(Schema.String),
  id: Schema.String,
  name: Schema.String,
}) {}

// Plain structs, not classes: a client sends them as object literals.
export const NewWishlist = Schema.Struct({
  currency: Currency,
  eventDate: Schema.optionalKey(Schema.NullOr(EventDate)),
  name: WishlistName,
});

export const Rename = Schema.Struct({ name: WishlistName });

export const ChangeCurrency = Schema.Struct({ currency: Currency });

/** Sets the event date, or clears it with `null`. */
export const SetEventDate = Schema.Struct({
  eventDate: Schema.NullOr(EventDate),
});

/** The id of a Wishlist in a path: a UUID, or 400. */
export const WishlistId = Schema.String.check(Schema.isUUID());

/** The most live Wishlists a User may own; a deleted one does not count. */
export const WISHLIST_LIMIT = 20;

/**
 * Create refused: the User already has `WISHLIST_LIMIT` live Wishlists. A
 * deleted one does not count.
 */
export const WishlistLimitReached = Schema.TaggedStruct(
  "WishlistLimitReached",
  {}
);

/** No live Wishlist of the caller's has this id: deleted, another User's, or none. */
export const WishlistNotFound = Schema.TaggedStruct("WishlistNotFound", {});

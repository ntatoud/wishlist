import { Schema, SchemaTransformation } from "effect";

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
  Schema.isNonEmpty({ message: "Enter a name." }),
  Schema.isMaxLength(NAME_MAX_LENGTH, {
    message: `Keep it to ${NAME_MAX_LENGTH} characters.`,
  }),
  // Postgres refuses a NUL in `text`: refused here, it answers 400, not 500.
  Schema.makeFilter((value: string) => !value.includes("\u0000"), {
    message: "Remove the invisible character.",
  })
);

/**
 * The currency of a Wishlist's prices, an ISO 4217 code. Changing it relabels
 * the prices, never converts them.
 */
export const Currency = Schema.String.check(
  Schema.makeFilter((value: string) => knownCurrencies.has(value), {
    message: "Choose a currency.",
  })
);

export class Wishlist extends Schema.Class<
  Wishlist,
  { readonly brand: unique symbol }
>("Wishlist")({
  createdAt: Schema.DateTimeUtcFromDate,
  currency: Schema.String,
  id: Schema.String,
  name: Schema.String,
}) {}

// Plain structs, not classes: a client sends them as object literals.
export const NewWishlist = Schema.Struct({
  currency: Currency,
  name: WishlistName,
});

export const Rename = Schema.Struct({ name: WishlistName });

export const ChangeCurrency = Schema.Struct({ currency: Currency });

/** The id of a Wishlist in a path: a UUID, or 400. */
export const WishlistId = Schema.String.check(Schema.isUUID());

/**
 * Create refused: the User already has a live Wishlist (one per User in V0).
 * A deleted one does not count.
 */
export const WishlistLimitReached = Schema.TaggedStruct(
  "WishlistLimitReached",
  {}
);

/** No live Wishlist of the caller's has this id: deleted, another User's, or none. */
export const WishlistNotFound = Schema.TaggedStruct("WishlistNotFound", {});

import { Schema, SchemaTransformation } from "effect";

import { validationMessage } from "@wishlist/contracts/validation-message";
import {
  WishNote,
  WishPrice,
  WishTitle,
  WishUrl,
} from "@wishlist/contracts/wishlists/wish";
import type { OwnedWish } from "@wishlist/contracts/wishlists/wish";

/** The digits after the decimal point of `currency`'s minor unit: 2 for EUR, 0 for JPY, 3 for KWD. */
export const fractionDigitsOf = (currency: string): number =>
  new Intl.NumberFormat("en", {
    currency,
    style: "currency",
  }).resolvedOptions().maximumFractionDigits ?? 2;

const emptyAsNull = SchemaTransformation.transform<string | null, string>({
  decode: (text) => (text.trim() === "" ? null : text),
  encode: (text) => text ?? "",
});

/** A text field that may stay empty: blank sends `null`, anything else goes through `schema`. */
const optional = <S extends Schema.Codec<string, string>>(schema: S) =>
  Schema.String.pipe(
    Schema.decodeTo(Schema.NullOr(Schema.String), emptyAsNull),
    Schema.decodeTo(Schema.NullOr(schema))
  );

// Spaces are dropped, so "1 234,50" reads as written in French.
const withoutSpaces = SchemaTransformation.transform<string, string>({
  decode: (text) => text.replaceAll(/\s/gu, ""),
  encode: (text) => text,
});

/** A price as the Owner types it in `currency`, with a dot or a comma, read as minor units. */
const PriceText = (currency: string) => {
  const digits = fractionDigitsOf(currency);
  const scale = 10 ** digits;

  const pattern =
    digits === 0
      ? /^\d+$/u
      : new RegExp(String.raw`^\d+(?:[.,]\d{1,${digits}})?$`, "u");

  const toMinorUnits = SchemaTransformation.transform<number | null, string>({
    decode: (text) => {
      if (text === "") {
        return null;
      }

      const [units = "", fraction = ""] = text.split(/[.,]/u);

      return Number(units) * scale + Number(fraction.padEnd(digits, "0"));
    },
    encode: (minor) => {
      if (minor === null) {
        return "";
      }

      if (digits === 0) {
        return String(minor);
      }

      const fraction = String(minor % scale).padStart(digits, "0");

      return `${Math.floor(minor / scale)}.${fraction}`;
    },
  });

  return Schema.String.pipe(
    Schema.decodeTo(Schema.String, withoutSpaces),
    Schema.check(
      Schema.makeFilter(
        (text: string) => text === "" || pattern.test(text),
        validationMessage("validation_wish_price_invalid")
      )
    ),
    Schema.decodeTo(Schema.NullOr(WishPrice), toMinorUnits)
  );
};

/**
 * The form that adds or edits a Wish on a Wishlist in `currency`: every field
 * is text, and decodes to what the API takes, the price in minor units.
 */
export const WishForm = (currency: string) =>
  Schema.Struct({
    note: optional(WishNote),
    price: PriceText(currency),
    title: WishTitle,
    url: optional(WishUrl),
  });

/** What the form starts from: empty to add a Wish, `wish` to edit it. */
export const wishFormValues = (
  wish: OwnedWish | null,
  currency: string
): ReturnType<typeof WishForm>["Encoded"] =>
  wish === null
    ? { note: "", price: "", title: "", url: "" }
    : Schema.encodeSync(WishForm(currency))({
        note: wish.note,
        price: wish.price,
        title: wish.title,
        url: wish.url,
      });

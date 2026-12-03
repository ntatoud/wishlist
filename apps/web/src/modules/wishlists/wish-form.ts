import { Schema, SchemaTransformation } from "effect";

import { validationMessage } from "@wishlist/contracts/validation-message";
import {
  WishNote,
  WishPrice,
  WishTitle,
  WishUrl,
} from "@wishlist/contracts/wishlists/wish";
import { optionalText } from "@wishlist/form";
import {
  currencyFractionDigits,
  minorUnitsPerMajor,
} from "@wishlist/i18n/format";

// Spaces are dropped, so "1 234,50" reads as written in French.
const withoutSpaces = SchemaTransformation.transform<string, string>({
  decode: (text) => text.replaceAll(/\s/gu, ""),
  encode: (text) => text,
});

/** A price as the Owner types it in `currency`, with a dot or a comma, read as minor units. */
const PriceText = (currency: string) => {
  const digits = currencyFractionDigits(currency);
  const scale = minorUnitsPerMajor(currency);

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
export const wishFormSchema = (currency: string) =>
  Schema.Struct({
    imageUrl: optionalText(WishUrl),
    note: optionalText(WishNote),
    price: PriceText(currency),
    title: WishTitle,
    url: optionalText(WishUrl),
  });

/** The fields of a Wish the form edits, an Owner's Wish or a Secret Wish. */
export interface WishContent {
  readonly imageUrl: string | null;
  readonly note: string | null;
  readonly price: number | null;
  readonly title: string;
  readonly url: string | null;
}

/** What the form starts from: empty to add a Wish, `wish` to edit it. */
export const wishFormValues = (
  wish: WishContent | null,
  currency: string
): ReturnType<typeof wishFormSchema>["Encoded"] =>
  wish === null
    ? { imageUrl: "", note: "", price: "", title: "", url: "" }
    : Schema.encodeSync(wishFormSchema(currency))({
        imageUrl: wish.imageUrl,
        note: wish.note,
        price: wish.price,
        title: wish.title,
        url: wish.url,
      });

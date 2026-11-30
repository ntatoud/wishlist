import { Schema } from "effect";

export class Placeholder extends Schema.Class<
  Placeholder,
  { readonly brand: unique symbol }
>("Placeholder")({
  createdAt: Schema.DateTimeUtcFromDate,
  id: Schema.String,
  label: Schema.String,
}) {}

export const LABEL_MAX_LENGTH = 200;

// A plain struct, not a class: a client sends it as an object literal.
export const NewPlaceholder = Schema.Struct({
  label: Schema.Trimmed.check(
    Schema.isNonEmpty(),
    Schema.isMaxLength(LABEL_MAX_LENGTH)
  ),
});

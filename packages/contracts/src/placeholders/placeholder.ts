import { Schema } from "effect";

import { validationMessage } from "#/validation-message.ts";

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
    Schema.isNonEmpty(validationMessage("validation_label_required")),
    Schema.isMaxLength(
      LABEL_MAX_LENGTH,
      validationMessage("validation_label_too_long", { max: LABEL_MAX_LENGTH })
    )
  ),
});

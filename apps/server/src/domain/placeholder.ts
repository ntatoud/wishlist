import { Schema } from "effect";

export class Placeholder extends Schema.Class<
  Placeholder,
  { readonly brand: unique symbol }
>("Placeholder")({
  createdAt: Schema.DateTimeUtcFromDate,
  id: Schema.String,
  label: Schema.String,
}) {}

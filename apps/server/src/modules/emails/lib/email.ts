import { Schema } from "effect";

/** An email to one address: its HTML, and the same words in plain text. */
export interface Email {
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

/** An email the transport did not accept: it may not reach its address. */
export class EmailNotSent extends Schema.TaggedError<
  EmailNotSent,
  { readonly brand: unique symbol }
>()("EmailNotSent", { cause: Schema.Defect() }) {}

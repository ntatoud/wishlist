import { Schema, SchemaTransformation } from "effect";

import { validationMessage } from "#/validation-message.ts";

export const CIRCLE_NAME_MAX_LENGTH = 50;

/** How many Circles one Owner may hold. */
export const MAX_CIRCLES = 20;

/**
 * The name of a Circle: trimmed, 1 to 50 characters. Unique among its Owner's
 * Circles in any letter case, which the server checks.
 */
export const CircleName = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim())
).check(
  Schema.isNonEmpty(validationMessage("validation_circle_name_required")),
  Schema.isMaxLength(
    CIRCLE_NAME_MAX_LENGTH,
    validationMessage("validation_circle_name_too_long", {
      max: CIRCLE_NAME_MAX_LENGTH,
    })
  ),
  // Postgres refuses a NUL in `text`: refused here, it answers 400, not 500.
  Schema.makeFilter(
    (value: string) => !value.includes("\u0000"),
    validationMessage("validation_circle_name_forbidden_character")
  )
);

/**
 * One of the caller's Circles, with how many Friends it holds. Only its Owner
 * ever reads it: a Friend never learns which Circles they are in.
 */
export class Circle extends Schema.Class<
  Circle,
  { readonly brand: unique symbol }
>("Circle")({
  createdAt: Schema.DateTimeUtcFromDate,
  friendCount: Schema.Int,
  id: Schema.String,
  name: Schema.String,
}) {}

// A plain struct, not a class: a client sends it as an object literal.
/** What a create or a rename sends. */
export const CircleInput = Schema.Struct({ name: CircleName });

/** The id of a Circle in a path: a UUID, or 400. */
export const CircleId = Schema.String.check(Schema.isUUID());

/** No Circle of the caller's has this id: another User's, deleted, or none. */
export const CircleNotFound = Schema.TaggedStruct("CircleNotFound", {});

/** Another of the caller's Circles holds this name, in any letter case. */
export const CircleNameTaken = Schema.TaggedStruct("CircleNameTaken", {});

/** Create refused: the caller already holds `MAX_CIRCLES` Circles. */
export const CircleLimitReached = Schema.TaggedStruct("CircleLimitReached", {});

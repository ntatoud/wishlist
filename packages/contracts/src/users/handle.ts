import { Schema, SchemaTransformation } from "effect";

import { validationMessage } from "#/validation-message.ts";

export const HANDLE_MIN_LENGTH = 3;

export const HANDLE_MAX_LENGTH = 20;

/**
 * The whole rule, as the `users_handle_format` check of the database states
 * it: a lowercase letter, then lowercase letters, digits or underscores.
 */
export const HANDLE_PATTERN = /^[a-z][a-z0-9_]{2,19}$/u;

const HANDLE_CHARACTERS = /^[a-z][a-z0-9_]*$/u;

/**
 * The unique name a User is found by, shown as `@alice`. Trimmed and
 * lowercased: one User per Handle, whatever its letter case.
 */
export const Handle = Schema.String.pipe(
  Schema.decode(
    SchemaTransformation.composeTransformation(
      SchemaTransformation.trim(),
      SchemaTransformation.toLowerCase()
    )
  )
).check(
  Schema.isNonEmpty(validationMessage("validation_handle_required")),
  Schema.makeFilter(
    (value: string) => value === "" || HANDLE_CHARACTERS.test(value),
    validationMessage("validation_handle_invalid")
  ),
  Schema.makeFilter(
    (value: string) => value === "" || value.length >= HANDLE_MIN_LENGTH,
    validationMessage("validation_handle_too_short", {
      min: HANDLE_MIN_LENGTH,
    })
  ),
  Schema.makeFilter(
    (value: string) => value.length <= HANDLE_MAX_LENGTH,
    validationMessage("validation_handle_too_long", { max: HANDLE_MAX_LENGTH })
  )
);

/**
 * Sign-up or a change of Handle refused: a User already has this Handle, in
 * any letter case, or it is reserved. A plain tagged struct on the wire, not
 * an error class.
 */
export const HandleAlreadyUsed = Schema.TaggedStruct("HandleAlreadyUsed", {});

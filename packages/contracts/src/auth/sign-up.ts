import { Schema, SchemaTransformation } from "effect";

export const DISPLAY_NAME_MAX_LENGTH = 50;

export const PASSWORD_MIN_LENGTH = 12;

// Any text around an @. yielded refuses what is not an email, and a refusal
// that late answers 500, so the contract refuses it first, with a 400.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/u;

/** Trimmed and lowercased: one User per email, whatever its letter case. */
export const Email = Schema.String.pipe(
  Schema.decode(
    SchemaTransformation.composeTransformation(
      SchemaTransformation.trim(),
      SchemaTransformation.toLowerCase()
    )
  )
).check(
  Schema.isPattern(EMAIL_PATTERN, { message: "Enter an email address." })
);

/** Trimmed; need not be unique. */
export const DisplayName = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim())
).check(
  Schema.isNonEmpty({ message: "Enter a display name." }),
  Schema.isMaxLength(DISPLAY_NAME_MAX_LENGTH, {
    message: `Use at most ${DISPLAY_NAME_MAX_LENGTH} characters.`,
  })
);

/** Counted in characters (code points), as yielded counts it: "😀" is one. */
const characterCount = (value: string): number => {
  let count = 0;

  for (const _character of value) {
    count += 1;
  }

  return count;
};

export const Password = Schema.String.check(
  Schema.makeFilter(
    (value: string) => characterCount(value) >= PASSWORD_MIN_LENGTH,
    { message: `Use at least ${PASSWORD_MIN_LENGTH} characters.` }
  )
);

// A plain struct, not a class: a client sends it as an object literal.
export const SignUpInput = Schema.Struct({
  displayName: DisplayName,
  email: Email,
  password: Password,
});

/** The User that Sign-up created, now signed in. */
export class SignedUpUser extends Schema.Class<
  SignedUpUser,
  { readonly brand: unique symbol }
>("SignedUpUser")({
  displayName: Schema.String,
  email: Schema.String,
  id: Schema.String,
}) {}

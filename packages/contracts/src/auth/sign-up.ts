import { Schema, SchemaTransformation } from "effect";

export const DISPLAY_NAME_MAX_LENGTH = 50;

export const PASSWORD_MIN_LENGTH = 12;

// Any text around an @: a mistyped email shows when its User signs in, and
// verifying the address is out of scope.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/u;

/** Trimmed and lowercased: one User per email, whatever its letter case. */
export const Email = Schema.String.pipe(
  Schema.decode(
    SchemaTransformation.composeTransformation(
      SchemaTransformation.trim(),
      SchemaTransformation.toLowerCase()
    )
  )
).check(Schema.isPattern(EMAIL_PATTERN, { message: "Enter an email address." }));

/** Trimmed; need not be unique. */
export const DisplayName = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim())
).check(
  Schema.isNonEmpty({ message: "Enter a display name." }),
  Schema.isMaxLength(DISPLAY_NAME_MAX_LENGTH, {
    message: `Keep it under ${DISPLAY_NAME_MAX_LENGTH} characters.`,
  })
);

export const Password = Schema.String.check(
  Schema.isMinLength(PASSWORD_MIN_LENGTH, {
    message: `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
  })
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

// oxlint-disable-next-line unicorn/throw-new-error -- a class factory, not a throw
export class EmailAlreadyUsed extends Schema.TaggedError<
  EmailAlreadyUsed,
  { readonly brand: unique symbol }
>()("EmailAlreadyUsed", {}) {
  override get message(): string {
    return "This email is already used.";
  }
}

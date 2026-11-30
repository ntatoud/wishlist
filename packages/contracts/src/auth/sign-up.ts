import { Schema as AuthSchema } from "@yielded/auth";
import { Schema, SchemaTransformation } from "effect";

export const DISPLAY_NAME_MAX_LENGTH = 50;

export const PASSWORD_MIN_LENGTH = 12;

// yielded's Email takes 320, but its password screening refuses an account
// name over 256 characters: the email is that account name.
const EMAIL_MAX_LENGTH = 256;

// yielded's own rule: ASCII addresses with a dotted domain. It refuses
// anything else after our check, which answers 500, so the contract refuses it
// first, with a 400.
const isYieldedEmail = Schema.is(AuthSchema.Email);

/** Trimmed and lowercased: one User per email, whatever its letter case. */
export const Email = Schema.String.pipe(
  Schema.decode(
    SchemaTransformation.composeTransformation(
      SchemaTransformation.trim(),
      SchemaTransformation.toLowerCase()
    )
  )
).check(
  Schema.isNonEmpty({ message: "Enter your email address." }),
  Schema.makeFilter((value: string) => value === "" || isYieldedEmail(value), {
    message: "Invalid email address. Expected format: name@example.com",
  }),
  Schema.makeFilter((value: string) => value.length <= EMAIL_MAX_LENGTH, {
    message: `Email address must be ${EMAIL_MAX_LENGTH} characters or fewer.`,
  })
);

/** Counted in characters (code points), as yielded counts: "😀" is one. */
const characterCount = (value: string): number => {
  let count = 0;

  for (const _character of value) {
    count += 1;
  }

  return count;
};

/** Trimmed, 1 to 50 characters; need not be unique. */
export const DisplayName = Schema.String.pipe(
  Schema.decode(SchemaTransformation.trim())
).check(
  Schema.isNonEmpty({ message: "Enter the name others will see." }),
  Schema.makeFilter(
    (value: string) => characterCount(value) <= DISPLAY_NAME_MAX_LENGTH,
    {
      message: `Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`,
    }
  )
);

export const PASSWORD_MAX_LENGTH = 1024;

const PASSWORD_MAX_BYTES = 4096;

// yielded's own test: with the `u` flag, a surrogate pair is one character
// and only a lone surrogate matches the class.
const NO_LONE_SURROGATE = /^[^\uD800-\uDFFF]*$/u;

const byteCount = (value: string): number =>
  new TextEncoder().encode(value).byteLength;

/**
 * yielded's new-password rules (`Password.defaultPasswordPolicy`), checked
 * here so a refusal is a 400 on the field: no lone surrogate, then counted
 * after NFC normalization.
 */
export const Password = Schema.String.check(
  Schema.isNonEmpty({ message: "Enter a password." }),
  Schema.isPattern(NO_LONE_SURROGATE, {
    message: "Password contains a character that can't be used.",
  }),
  Schema.makeFilter(
    (value: string) =>
      value === "" ||
      characterCount(value.normalize("NFC")) >= PASSWORD_MIN_LENGTH,
    {
      message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    }
  ),
  Schema.makeFilter(
    (value: string) =>
      characterCount(value.normalize("NFC")) <= PASSWORD_MAX_LENGTH &&
      byteCount(value.normalize("NFC")) <= PASSWORD_MAX_BYTES,
    {
      message: `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`,
    }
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

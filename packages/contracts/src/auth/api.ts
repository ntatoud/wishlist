import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";

import { EmailAlreadyUsed } from "#/auth/email-already-used.ts";
import { SignedUpUser, SignUpInput } from "#/auth/sign-up.ts";

/**
 * Our own auth actions, beside yielded's `auth` group. Sign-up signs the new
 * User in: it answers with the Session cookie.
 */
export class UsersApi extends HttpApiGroup.make("users").add(
  HttpApiEndpoint.post("signUp", "/sign-up", {
    error: EmailAlreadyUsed.pipe(HttpApiSchema.status(409)),
    payload: SignUpInput,
    success: SignedUpUser.pipe(HttpApiSchema.status(201)),
  })
) {}

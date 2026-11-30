import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";

import { EmailAlreadyUsed } from "#/auth/email-already-used.ts";
import { SignedUpUser, SignUpInput } from "#/auth/sign-up.ts";

/**
 * Our own auth actions under `/api/auth`, beside yielded's `session` group.
 * Sign-up signs the new User in: it answers with the Session cookie.
 */
export class SignUpApi extends HttpApiGroup.make("auth")
  .add(
    HttpApiEndpoint.post("signUp", "/auth/sign-up", {
      error: EmailAlreadyUsed.pipe(HttpApiSchema.status(409)),
      payload: SignUpInput,
      success: SignedUpUser.pipe(HttpApiSchema.status(201)),
    })
  )
  .annotateMerge(
    OpenApi.annotations({
      description:
        "Our own auth actions, beside yielded's `session` group: yielded has no browser action for Sign-up. Sign-up creates the User and signs them in with the Session cookie.",
    })
  ) {}

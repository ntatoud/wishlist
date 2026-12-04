import { Effect, Schema } from "effect";

import { SignUpInput } from "@zenvie/contracts/auth/sign-up";
import { FieldRefusedError, SubmitFailedError } from "@zenvie/form";
import { m } from "@zenvie/i18n/messages";

import { api } from "#/lib/api.ts";

const decodeSignUp = Schema.decodeSync(SignUpInput);

/**
 * The one Sign-up request, as an Effect that fails with the field the API
 * refused (`email` or `handle`), or with `SubmitFailedError`.
 */
export const requestSignUp = (values: typeof SignUpInput.Encoded) =>
  api.auth.signUp.effect({ payload: decodeSignUp(values) }).pipe(
    Effect.catchTags(
      {
        EmailAlreadyUsed: (cause) =>
          Effect.fail(
            new FieldRefusedError("email", m.auth_email_already_used(), {
              cause,
            })
          ),
        HandleAlreadyUsed: (cause) =>
          Effect.fail(
            new FieldRefusedError("handle", m.auth_handle_already_used(), {
              cause,
            })
          ),
      },
      (cause) =>
        Effect.fail(new SubmitFailedError(m.auth_sign_up_failed(), { cause }))
    )
  );

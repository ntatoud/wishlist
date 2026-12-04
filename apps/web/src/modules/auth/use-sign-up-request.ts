import { Effect, Schema } from "effect";

import { SignUpInput } from "@zenvie/contracts/auth/sign-up";
import { useMutation } from "@zenvie/effect-query/use-mutation";
import { failSubmit, FieldRefusedError } from "@zenvie/form";
import { m } from "@zenvie/i18n/messages";

import { api } from "#/lib/api.ts";

const decodeSignUp = Schema.decodeSync(SignUpInput);

/**
 * The one Sign-up request, as an Effect that fails with the field the API
 * refused (`email` or `handle`), or with `SubmitFailedError`.
 */
export const useSignUpRequest = () => {
  const signUp = useMutation(api.auth.signUp.mutationOptions());

  return (values: typeof SignUpInput.Encoded) =>
    signUp.mutate({ payload: decodeSignUp(values) }).pipe(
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
        failSubmit(m.auth_sign_up_failed())
      )
    );
};

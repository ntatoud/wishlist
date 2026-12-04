import { useMutation } from "@tanstack/react-query";
import { Effect, Schema } from "effect";

import { EmailAlreadyUsed } from "@zenvie/contracts/auth/email-already-used";
import { SignUpInput } from "@zenvie/contracts/auth/sign-up";
import { HandleAlreadyUsed } from "@zenvie/contracts/users/handle";
import { FieldRefusedError, SubmitFailedError } from "@zenvie/form";
import { m } from "@zenvie/i18n/messages";

import { api } from "#/lib/api.ts";

const decodeSignUp = Schema.decodeSync(SignUpInput);

const isEmailAlreadyUsed = Schema.is(EmailAlreadyUsed);

const isHandleAlreadyUsed = Schema.is(HandleAlreadyUsed);

/**
 * The one Sign-up request, as an Effect that fails with the field the API
 * refused (`email` or `handle`), or with `SubmitFailedError`.
 */
export const useSignUpRequest = () => {
  const signUp = useMutation(api.auth.signUp.mutationOptions());

  return (values: typeof SignUpInput.Encoded) =>
    Effect.tryPromise({
      catch: (error) => {
        if (isEmailAlreadyUsed(error)) {
          return new FieldRefusedError("email", m.auth_email_already_used(), {
            cause: error,
          });
        }

        if (isHandleAlreadyUsed(error)) {
          return new FieldRefusedError("handle", m.auth_handle_already_used(), {
            cause: error,
          });
        }

        return new SubmitFailedError(m.auth_sign_up_failed(), {
          cause: error,
        });
      },
      try: async () =>
        await signUp.mutateAsync({ payload: decodeSignUp(values) }),
    });
};

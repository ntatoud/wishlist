import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Effect, Schema } from "effect";

import { EmailAlreadyUsed } from "@wishlist/contracts/auth/email-already-used";
import {
  PASSWORD_MIN_LENGTH,
  SignUpInput,
} from "@wishlist/contracts/auth/sign-up";
import {
  FieldRefusedError,
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";

import { api } from "#/lib/api.ts";
import { useForgetCurrentUser } from "#/modules/auth/current-user.ts";

const decodeSignUp = Schema.decodeSync(SignUpInput);

const emptySignUp: typeof SignUpInput.Encoded = {
  displayName: "",
  email: "",
  password: "",
};

const isEmailAlreadyUsed = Schema.is(EmailAlreadyUsed);

export const SignUpForm = () => {
  const navigate = useNavigate();
  const forgetCurrentUser = useForgetCurrentUser();
  const signUp = useMutation(api.auth.signUp.mutationOptions());

  const form = useAppForm({
    ...schemaFormOptions(SignUpInput, emptySignUp),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            isEmailAlreadyUsed(error)
              ? new FieldRefusedError(
                  "email",
                  "This email is already used. Sign in instead.",
                  { cause: error }
                )
              : new SubmitFailedError("Could not sign you up. Try again.", {
                  cause: error,
                }),
          try: async () =>
            await signUp.mutateAsync({ payload: decodeSignUp(value) }),
        }).pipe(
          Effect.flatMap(() =>
            Effect.promise(async () => {
              forgetCurrentUser();
              await navigate({ to: "/" });
            })
          )
        )
      );
    },
  });

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-6">
        <form.AppField name="displayName">
          {(field) => (
            <field.Root>
              <field.Label>Display name</field.Label>
              <field.Text autoComplete="nickname" />
            </field.Root>
          )}
        </form.AppField>
        <form.AppField name="email">
          {(field) => (
            <field.Root>
              <field.Label>Email</field.Label>
              <field.Text autoComplete="email" type="email" />
            </field.Root>
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.Root>
              <field.Label>Password</field.Label>
              <field.Password autoComplete="new-password" />
              <field.Description>
                At least {PASSWORD_MIN_LENGTH} characters.
              </field.Description>
            </field.Root>
          )}
        </form.AppField>
        <form.SubmitButton>Sign up</form.SubmitButton>
      </form.Root>
    </form.AppForm>
  );
};

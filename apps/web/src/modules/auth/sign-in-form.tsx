import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Effect, Schema } from "effect";

import { SignInInput, SignInRefused } from "@wishlist/contracts/auth/sign-in";
import {
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { useForgetCurrentUser } from "#/modules/auth/current-user.ts";

const decodeSignIn = Schema.decodeSync(SignInInput);

const emptySignIn: typeof SignInInput.Encoded = { login: "", password: "" };

// One message for every refusal, so the page never says whether a User exists.
const isSignInRefused = Schema.is(SignInRefused);

export const SignInForm = ({ redirect }: { readonly redirect: string }) => {
  const navigate = useNavigate();
  const forgetCurrentUser = useForgetCurrentUser();
  const signIn = useMutation(api.auth.signIn.mutationOptions());

  const form = useAppForm({
    ...schemaFormOptions(SignInInput, emptySignIn),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            new SubmitFailedError(
              isSignInRefused(error)
                ? m.auth_sign_in_refused()
                : m.auth_sign_in_failed(),
              { cause: error }
            ),
          try: async () => {
            await signIn.mutateAsync({
              payload: decodeSignIn(value),
            });
          },
        }).pipe(
          Effect.flatMap(() =>
            Effect.promise(async () => {
              forgetCurrentUser();
              await navigate({ href: redirect });
            })
          )
        )
      );
    },
  });

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-6">
        <form.AppField name="login">
          {(field) => (
            <field.Root>
              <field.Label>{m.auth_login_label()}</field.Label>
              <field.Text autoComplete="username" />
            </field.Root>
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.Root>
              <field.Label>{m.auth_password_label()}</field.Label>
              <field.Password autoComplete="current-password" />
            </field.Root>
          )}
        </form.AppField>
        <form.SubmitButton>{m.auth_sign_in_submit()}</form.SubmitButton>
      </form.Root>
    </form.AppForm>
  );
};

import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Effect, Schema } from "effect";

import { Email } from "@wishlist/contracts/auth/sign-up";
import {
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";

import { api } from "#/lib/api.ts";
import { useForgetCurrentUser } from "#/modules/auth/current-user.ts";

// No length rule: it would hint at the password policy before the API says the password is wrong.
const SignInInput = Schema.Struct({
  email: Email,
  password: Schema.String.check(
    Schema.isNonEmpty({ message: "Enter your password." })
  ),
});

const decodeSignIn = Schema.decodeSync(SignInInput);

const emptySignIn: typeof SignInInput.Encoded = { email: "", password: "" };

// One message for every refusal, so the page never says whether an email belongs to a User.
const isSignInRefused = Schema.is(Schema.TaggedStruct("Failure", {}));

export const SignInForm = ({ redirect }: { readonly redirect: string }) => {
  const navigate = useNavigate();
  const forgetCurrentUser = useForgetCurrentUser();
  const signIn = useMutation(api.session.signIn.mutationOptions());

  const form = useAppForm({
    ...schemaFormOptions(SignInInput, emptySignIn),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            new SubmitFailedError(
              isSignInRefused(error)
                ? "Email or password is incorrect."
                : "Could not sign you in. Try again.",
              { cause: error }
            ),
          try: async () =>
            await signIn.mutateAsync({
              payload: { payload: decodeSignIn(value) },
            }),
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
              <field.Password autoComplete="current-password" />
            </field.Root>
          )}
        </form.AppField>
        <form.SubmitButton>Sign in</form.SubmitButton>
      </form.Root>
    </form.AppForm>
  );
};

import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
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
import { Schema } from "effect";

import { api } from "#/lib/api.ts";

const decodeSignUp = Schema.decodeSync(SignUpInput);

const emptySignUp: typeof SignUpInput.Encoded = {
  displayName: "",
  email: "",
  password: "",
};

const isEmailAlreadyUsed = Schema.is(EmailAlreadyUsed);

export const SignUpForm = () => {
  const navigate = useNavigate();
  const signUp = useMutation(api.users.signUp.mutationOptions());

  const form = useAppForm({
    ...schemaFormOptions(SignUpInput, emptySignUp),
    onSubmit: async ({ value }) => {
      try {
        await signUp.mutateAsync({ payload: decodeSignUp(value) });
      } catch (error) {
        // The API refused the email: the message goes on its field.
        if (isEmailAlreadyUsed(error)) {
          throw new FieldRefusedError(
            "email",
            "This email is already used. Sign in instead.",
            { cause: error }
          );
        }

        throw new SubmitFailedError("Could not sign you up. Try again.", {
          cause: error,
        });
      }

      await navigate({ to: "/" });
    },
  });

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-4">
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
              <field.Description>
                At least {PASSWORD_MIN_LENGTH} characters.
              </field.Description>
              <field.Password autoComplete="new-password" />
            </field.Root>
          )}
        </form.AppField>
        <form.SubmitButton>Sign up</form.SubmitButton>
      </form.Root>
    </form.AppForm>
  );
};

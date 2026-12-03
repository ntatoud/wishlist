import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Effect, Schema } from "effect";

import { EmailAlreadyUsed } from "@wishlist/contracts/auth/email-already-used";
import {
  PASSWORD_MIN_LENGTH,
  SignUpInput,
} from "@wishlist/contracts/auth/sign-up";
import { HandleAlreadyUsed } from "@wishlist/contracts/users/handle";
import {
  FieldRefusedError,
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import { Separator } from "@wishlist/ui/separator";

import { api } from "#/lib/api.ts";
import { useSwitchUser } from "#/modules/auth/current-user.ts";

const decodeSignUp = Schema.decodeSync(SignUpInput);

const emptySignUp: typeof SignUpInput.Encoded = {
  displayName: "",
  email: "",
  handle: "",
  password: "",
};

const isEmailAlreadyUsed = Schema.is(EmailAlreadyUsed);

const isHandleAlreadyUsed = Schema.is(HandleAlreadyUsed);

const useSignUpForm = (redirect: string) => {
  const switchUser = useSwitchUser();
  const signUp = useMutation(api.auth.signUp.mutationOptions());

  return useAppForm({
    ...schemaFormOptions(SignUpInput, emptySignUp),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) => {
            if (isEmailAlreadyUsed(error)) {
              return new FieldRefusedError(
                "email",
                m.auth_email_already_used(),
                { cause: error }
              );
            }

            if (isHandleAlreadyUsed(error)) {
              return new FieldRefusedError(
                "handle",
                m.auth_handle_already_used(),
                { cause: error }
              );
            }

            return new SubmitFailedError(m.auth_sign_up_failed(), {
              cause: error,
            });
          },
          try: async () =>
            await signUp.mutateAsync({ payload: decodeSignUp(value) }),
        })
      );
      await switchUser(redirect);
    },
  });
};

const LINK = "{link}";

/**
 * "By creating an account, you accept the privacy policy", the policy linked.
 * One message, so each Language places the link where its sentence needs it.
 */
const PrivacyNotice = () => {
  const [before, after] = m
    .auth_sign_up_privacy_notice({ link: LINK })
    .split(LINK);

  return (
    <p className="text-muted-foreground text-center text-sm text-pretty sm:text-xs">
      {before}
      <Link
        className="text-foreground hover:text-primary underline underline-offset-4 transition-colors"
        to="/privacy"
      >
        {m.auth_sign_up_privacy_link()}
      </Link>
      {after}
    </p>
  );
};

export const SignUpForm = ({ redirect }: { readonly redirect: string }) => {
  const form = useSignUpForm(redirect);

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-6">
        {/* Who the User is to others, then how they sign in. */}
        <div className="flex flex-col gap-4">
          <form.AppField name="displayName">
            {(field) => (
              <field.Root>
                <field.Label>{m.auth_display_name_label()}</field.Label>
                <field.Text autoComplete="nickname" />
              </field.Root>
            )}
          </form.AppField>
          <form.AppField name="handle">
            {(field) => (
              <field.Root>
                <field.Label>{m.auth_handle_label()}</field.Label>
                <field.Text autoComplete="username" prefix="@" />
              </field.Root>
            )}
          </form.AppField>
        </div>
        <Separator />
        <div className="flex flex-col gap-4">
          <form.AppField name="email">
            {(field) => (
              <field.Root>
                <field.Label>{m.auth_email_label()}</field.Label>
                <field.Text autoComplete="email" type="email" />
              </field.Root>
            )}
          </form.AppField>
          <form.AppField name="password">
            {(field) => (
              <field.Root>
                <field.Label>{m.auth_password_label()}</field.Label>
                <field.Password autoComplete="new-password" />
                <field.Description>
                  {m.auth_password_hint({ min: PASSWORD_MIN_LENGTH })}
                </field.Description>
              </field.Root>
            )}
          </form.AppField>
        </div>
        <div className="flex flex-col gap-3">
          <form.SubmitButton>{m.auth_sign_up_submit()}</form.SubmitButton>
          {/* Informs: the contract is the legal basis, so no consent and no checkbox. */}
          <PrivacyNotice />
        </div>
      </form.Root>
    </form.AppForm>
  );
};

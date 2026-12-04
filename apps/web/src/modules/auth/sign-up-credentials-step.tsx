import { PASSWORD_MIN_LENGTH } from "@zenvie/contracts/auth/sign-up";
import { m } from "@zenvie/i18n/messages";

import type { SignUpForms } from "#/modules/auth/use-sign-up.ts";

/** Step 1 of Sign-up: the email and password the User signs in with. */
export const SignUpCredentialsStep = ({
  form,
}: {
  readonly form: SignUpForms["credentialsForm"];
}) => (
  <form.AppForm>
    <form.Root className="flex flex-col gap-6">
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
      <form.SubmitButton>{m.auth_sign_up_continue()}</form.SubmitButton>
    </form.Root>
  </form.AppForm>
);

import { m } from "@zenvie/i18n/messages";

import { PrivacyNotice } from "#/modules/auth/privacy-notice.tsx";
import type { SignUpForms } from "#/modules/auth/use-sign-up.ts";

/**
 * Step 2 of Sign-up: who the User is to others, then the one Sign-up request.
 * Its way back to step 1 is the arrow of the page's header.
 */
export const SignUpProfileStep = ({
  form,
}: {
  readonly form: SignUpForms["profileForm"];
}) => (
  <form.AppForm>
    <form.Root className="flex flex-col gap-6">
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
      <form.SubmitButton>{m.auth_sign_up_submit()}</form.SubmitButton>
      <PrivacyNotice />
    </form.Root>
  </form.AppForm>
);

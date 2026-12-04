import { useRouter } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";

import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";

import { PrivacyNotice } from "#/modules/auth/privacy-notice.tsx";
import type { SignUpForms } from "#/modules/auth/use-sign-up.ts";

/**
 * Step 2 of Sign-up: who the User is to others, then the one Sign-up request.
 * It shows only after step 1 in this page, so Back is browser Back, kept on
 * screen for an installed app, which has no browser button.
 */
export const SignUpProfileStep = ({
  form,
}: {
  readonly form: SignUpForms["profileForm"];
}) => {
  const { history } = useRouter();

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-6">
        <Button
          className="-ml-2 self-start"
          size="sm"
          type="button"
          variant="ghost"
          onClick={() => {
            history.back();
          }}
        >
          <ArrowLeftIcon aria-hidden data-icon="inline-start" />
          {m.common_back()}
        </Button>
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
};

import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { ChangeDisplayName } from "@wishlist/contracts/auth/change-display-name";
import type { User } from "@wishlist/contracts/auth/current-user";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { useUpdateCurrentUser } from "#/modules/auth/current-user.ts";

const decodeChangeDisplayName = Schema.decodeSync(ChangeDisplayName);

const useDisplayNameForm = (
  user: typeof User.Type,
  controller: ResponsiveDialogController
) => {
  const updateCurrentUser = useUpdateCurrentUser();

  const change = useMutation(
    api.auth.changeDisplayName.mutationOptions({
      onSuccess: async (changed) => {
        await updateCurrentUser(changed);
      },
    })
  );

  return useAppForm({
    ...schemaFormOptions(ChangeDisplayName, { displayName: user.displayName }),
    onSubmit: async ({ value }) => {
      await orSubmitFailed(
        change.mutateAsync({ payload: decodeChangeDisplayName(value) }),
        m.account_display_name_failed()
      );
      controller.close();
    },
  });
};

/** A form to change the User's display name, in a dialog, or a sheet on a phone. */
export const DisplayNameDialog = ({
  user,
  controller,
}: {
  readonly user: typeof User.Type;
  readonly controller: ResponsiveDialogController;
}) => {
  const form = useDisplayNameForm(user, controller);

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the name as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset({ displayName: user.displayName });
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {m.account_display_name_title()}
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="displayName">
              {(field) => (
                <field.Root>
                  <field.Label>{m.auth_display_name_label()}</field.Label>
                  <field.Text autoComplete="nickname" />
                </field.Root>
              )}
            </form.AppField>
            <form.Errors />
            <ResponsiveDialogFooter>
              <form.SubmitButton>
                {m.account_display_name_save()}
              </form.SubmitButton>
            </ResponsiveDialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

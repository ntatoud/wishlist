import { useMutation } from "@tanstack/react-query";

import { ChangeDisplayName } from "@wishlist/contracts/auth/change-display-name";
import type { User } from "@wishlist/contracts/auth/current-user";
import { m } from "@wishlist/i18n/messages";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { TextField } from "#/modules/app/text-field.tsx";
import { useEditForm } from "#/modules/app/use-edit-form.ts";
import { useUpdateCurrentUser } from "#/modules/auth/current-user.ts";

/** A form to change the User's display name, in a dialog, or a sheet on a phone. */
export const DisplayNameDialog = ({
  user,
  controller,
}: {
  readonly user: typeof User.Type;
  readonly controller: ResponsiveDialogController;
}) => {
  const updateCurrentUser = useUpdateCurrentUser();
  const change = useMutation(api.auth.changeDisplayName.mutationOptions());

  const form = useEditForm({
    controller,
    failed: m.account_display_name_failed(),
    onSaved: updateCurrentUser,
    save: async (payload) => await change.mutateAsync({ payload }),
    schema: ChangeDisplayName,
    values: { displayName: user.displayName },
  });

  return (
    <EditDialog
      controller={controller}
      form={form}
      submit={m.account_display_name_save()}
      title={m.account_display_name_title()}
    >
      <form.AppField name="displayName">
        {(field) => (
          <TextField
            field={field}
            label={m.auth_display_name_label()}
            autoComplete="nickname"
          />
        )}
      </form.AppField>
    </EditDialog>
  );
};

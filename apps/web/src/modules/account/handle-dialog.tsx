import { useMutation } from "@tanstack/react-query";
import { Effect, Schema } from "effect";

import type { User } from "@wishlist/contracts/auth/current-user";
import { ChangeHandle } from "@wishlist/contracts/users/change-handle";
import { HandleAlreadyUsed } from "@wishlist/contracts/users/handle";
import { FieldRefusedError } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { TextField } from "#/modules/app/text-field.tsx";
import { useEditForm } from "#/modules/app/use-edit-form.ts";
import { useUpdateCurrentUser } from "#/modules/auth/current-user.ts";

const isHandleAlreadyUsed = Schema.is(HandleAlreadyUsed);

/**
 * The new Handle, in a dialog, or a sheet on a phone, which warns that the
 * old one is free for anyone at once before it saves.
 */
export const HandleDialog = ({
  controller,
  user,
}: {
  readonly controller: ResponsiveDialogController;
  readonly user: typeof User.Type;
}) => {
  const updateCurrentUser = useUpdateCurrentUser();
  const change = useMutation(api.auth.changeHandle.mutationOptions());

  const form = useEditForm({
    controller,
    failed: m.account_handle_failed(),
    // After the dialog closes: its warning names the Handle as it was.
    onSaved: updateCurrentUser,
    save: async (payload) =>
      await Effect.runPromise(
        Effect.tryPromise({
          // A reserved Handle answers as a taken one.
          catch: (error) =>
            isHandleAlreadyUsed(error)
              ? new FieldRefusedError("handle", m.auth_handle_already_used(), {
                  cause: error,
                })
              : error,
          try: async () => await change.mutateAsync({ payload }),
        })
      ),
    schema: ChangeHandle,
    values: { handle: user.handle },
  });

  return (
    <EditDialog
      controller={controller}
      description={m.account_handle_warning({ handle: user.handle })}
      form={form}
      submit={m.account_handle_save()}
      title={m.account_handle_title()}
    >
      <form.AppField name="handle">
        {(field) => (
          <TextField
            field={field}
            label={m.auth_handle_label()}
            autoComplete="username"
            prefix="@"
          />
        )}
      </form.AppField>
    </EditDialog>
  );
};

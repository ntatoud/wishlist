import { useMutation } from "@tanstack/react-query";
import { Effect, Schema } from "effect";

import type { User } from "@wishlist/contracts/auth/current-user";
import { ChangeHandle } from "@wishlist/contracts/users/change-handle";
import { HandleAlreadyUsed } from "@wishlist/contracts/users/handle";
import {
  FieldRefusedError,
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useResponsiveDialogController,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { useUpdateCurrentUser } from "#/modules/auth/current-user.ts";

const decodeChangeHandle = Schema.decodeSync(ChangeHandle);

const isHandleAlreadyUsed = Schema.is(HandleAlreadyUsed);

const useHandleForm = (
  user: typeof User.Type,
  controller: ResponsiveDialogController
) => {
  const updateCurrentUser = useUpdateCurrentUser();
  const change = useMutation(api.auth.changeHandle.mutationOptions());

  return useAppForm({
    ...schemaFormOptions(ChangeHandle, { handle: user.handle }),
    onSubmit: async ({ value }) => {
      const changed = await Effect.runPromise(
        Effect.tryPromise({
          // A reserved Handle answers as a taken one.
          catch: (error) =>
            isHandleAlreadyUsed(error)
              ? new FieldRefusedError("handle", m.auth_handle_already_used(), {
                  cause: error,
                })
              : new SubmitFailedError(m.account_handle_failed(), {
                  cause: error,
                }),
          try: async () =>
            await change.mutateAsync({ payload: decodeChangeHandle(value) }),
        })
      );

      controller.close();
      await updateCurrentUser(changed);
    },
  });
};

/**
 * The new Handle, in a dialog, or a sheet on a phone, which warns that the
 * old one is free for anyone at once before it saves.
 */
const HandleDialog = ({
  controller,
  user,
}: {
  readonly controller: ResponsiveDialogController;
  readonly user: typeof User.Type;
}) => {
  const form = useHandleForm(user, controller);

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the Handle as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset({ handle: user.handle });
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {m.account_handle_title()}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {m.account_handle_warning({ handle: user.handle })}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="handle">
              {(field) => (
                <field.Root>
                  <field.Label>{m.auth_handle_label()}</field.Label>
                  <field.Text autoComplete="username" prefix="@" />
                </field.Root>
              )}
            </form.AppField>
            <ResponsiveDialogFooter>
              <Button
                onClick={() => {
                  controller.close();
                }}
                type="button"
                variant="ghost"
              >
                {m.common_cancel()}
              </Button>
              <form.SubmitButton>{m.account_handle_save()}</form.SubmitButton>
            </ResponsiveDialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

/** The User's Handle, with Edit, which opens the form to change it. */
export const HandleSetting = ({
  user,
  valueClassName,
}: {
  readonly user: typeof User.Type;
  readonly valueClassName: string;
}) => {
  const controller = useResponsiveDialogController();

  return (
    <AccountSetting label={m.auth_handle_label()}>
      <div className="flex w-full items-center justify-between gap-3 @xl:justify-end">
        <span className={valueClassName}>
          {m.common_handle({ handle: user.handle })}
        </span>
        <Button
          aria-label={m.account_handle_edit_label()}
          className="-mr-3"
          onClick={async () => {
            await controller.open();
          }}
          size="sm"
          variant="ghost"
        >
          {m.account_handle_edit()}
        </Button>
      </div>
      <HandleDialog controller={controller} user={user} />
    </AccountSetting>
  );
};

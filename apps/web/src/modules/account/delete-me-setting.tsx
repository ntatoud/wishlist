import { useMutation } from "@tanstack/react-query";
import { Effect, Schema } from "effect";
import { TrashIcon } from "lucide-react";

import { DeleteMeInput } from "@wishlist/contracts/auth/delete-me";
import { WrongPassword } from "@wishlist/contracts/auth/wrong-password";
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
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useResponsiveDialogController,
} from "@wishlist/ui/responsive-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { useSwitchUser } from "#/modules/auth/current-user.ts";

const decodeDeleteMe = Schema.decodeSync(DeleteMeInput);

const isWrongPassword = Schema.is(WrongPassword);

const emptyDeleteMe: typeof DeleteMeInput.Encoded = { password: "" };

// Once deleted, every Session is gone: the User leaves as after a Sign-out.
const useDeleteMeForm = () => {
  const switchUser = useSwitchUser();
  const deleteMe = useMutation(api.auth.deleteMe.mutationOptions());

  return useAppForm({
    ...schemaFormOptions(DeleteMeInput, emptyDeleteMe),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            isWrongPassword(error)
              ? new FieldRefusedError(
                  "password",
                  m.account_delete_wrong_password(),
                  { cause: error }
                )
              : new SubmitFailedError(m.account_delete_failed(), {
                  cause: error,
                }),
          try: async () => {
            await deleteMe.mutateAsync({ payload: decodeDeleteMe(value) });
          },
        })
      );
      toast.success(m.account_deleted());
      await switchUser("/sign-in");
    },
  });
};

/** What deleting oneself takes away, one line each. */
const LostList = ({ handle }: { readonly handle: string }) => (
  <ul className="bg-muted/60 text-muted-foreground flex list-disc flex-col gap-2 rounded-2xl py-3 pr-3 pl-8 text-sm">
    <li>{m.account_delete_lost_wishlists()}</li>
    <li>{m.account_delete_lost_friends()}</li>
    <li>
      {m.account_delete_lost_handle({
        handle: m.common_handle({ handle }),
      })}
    </li>
  </ul>
);

// Neon keeps the production database's history this long (its history
// window): a deleted User's rows leave backups once it has passed.
const BACKUPS_URL =
  "https://neon.com/docs/postgres/backup-restore/history-window";

/** When a deleted User's data leaves the backups too. */
const BackupsNotice = () => (
  <p className="text-muted-foreground text-sm">
    {m.account_delete_backups()}{" "}
    <a
      className="text-foreground font-medium underline underline-offset-4"
      href={BACKUPS_URL}
      rel="noopener noreferrer"
      target="_blank"
    >
      {m.account_delete_backups_link()}
    </a>
  </p>
);

/**
 * The Account row that deletes the User, behind a dialog that says what is
 * lost and asks for the password again.
 */
export const DeleteMeSetting = ({ handle }: { readonly handle: string }) => {
  const controller = useResponsiveDialogController();
  const form = useDeleteMeForm();

  return (
    <AccountSetting
      description={m.account_delete_description()}
      label={m.account_delete_label()}
    >
      <Button
        onClick={async () => {
          await controller.open();
        }}
        variant="destructive"
      >
        <TrashIcon aria-hidden data-icon="inline-start" />
        {m.account_delete_open()}
      </Button>
      <ResponsiveDialog
        controller={controller}
        // Mounted while closed: each open starts with no password typed.
        onOpenChange={(open) => {
          if (open) {
            form.reset(emptyDeleteMe);
          }
        }}
      >
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {m.account_delete_title()}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {m.account_delete_warning()}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <form.AppForm>
            <form.Root className="flex flex-col gap-6">
              <LostList handle={handle} />
              <form.AppField name="password">
                {(field) => (
                  <field.Root>
                    <field.Label>
                      {m.account_delete_password_label()}
                    </field.Label>
                    <field.Password autoComplete="current-password" />
                  </field.Root>
                )}
              </form.AppField>
              {/* After the password: its link would take the dialog's first focus. */}
              <BackupsNotice />
              <form.DialogFooter>
                <form.SubmitButton variant="destructive">
                  {m.account_delete_confirm()}
                </form.SubmitButton>
              </form.DialogFooter>
            </form.Root>
          </form.AppForm>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </AccountSetting>
  );
};

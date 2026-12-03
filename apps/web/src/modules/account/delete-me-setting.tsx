import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";
import { DownloadIcon, TrashIcon } from "lucide-react";
import { useRef } from "react";
import type { RefObject } from "react";

import { DeleteMeInput } from "@wishlist/contracts/auth/delete-me";
import {
  FieldRefusedError,
  schemaFormOptions,
  showFieldRefused,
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
import { useDownloadDataExport } from "#/modules/account/data-export-download.ts";
import {
  confirmedByPassword,
  PasswordConfirmationField,
} from "#/modules/account/password-confirmation.tsx";
import { useSwitchUser } from "#/modules/auth/current-user.ts";

const decodeDeleteMe = Schema.decodeSync(DeleteMeInput);

const emptyDeleteMe: typeof DeleteMeInput.Encoded = { password: "" };

// Once deleted, every Session is gone: the User leaves as after a Sign-out.
// So a download under way finishes first, or it would lose its Session.
const useDeleteMeForm = (downloading: RefObject<Promise<void> | null>) => {
  const switchUser = useSwitchUser();
  const deleteMe = useMutation(api.me.delete.mutationOptions());

  return useAppForm({
    ...schemaFormOptions(DeleteMeInput, emptyDeleteMe),
    onSubmit: async ({ value }) => {
      await downloading.current;
      await confirmedByPassword(async () => {
        await deleteMe.mutateAsync({ payload: decodeDeleteMe(value) });
      }, m.account_delete_failed());
      toast.success(m.account_deleted());
      await switchUser("/sign-in");
    },
  });
};

type DeleteMeForm = ReturnType<typeof useDeleteMeForm>;

const downloadBeforeDeleting = async (
  form: DeleteMeForm,
  download: ReturnType<typeof useDownloadDataExport>["download"],
  password: string
): Promise<void> => {
  try {
    await download({ password });
  } catch (error) {
    if (error instanceof FieldRefusedError) {
      showFieldRefused(form, error);
    } else {
      toast.error(m.account_export_failed());
    }
  }
};

/**
 * Downloads the Data export with the password typed for the deletion, which
 * it neither submits nor closes. A wrong password shows on the field, as the
 * deletion's would.
 */
const DownloadMyDataButton = ({
  downloading,
  form,
}: {
  readonly downloading: RefObject<Promise<void> | null>;
  readonly form: DeleteMeForm;
}) => {
  const { download, isPending } = useDownloadDataExport();

  return (
    <form.Subscribe
      selector={(state) => [state.values.password, state.isSubmitting] as const}
    >
      {([password, isSubmitting]) => (
        <Button
          disabled={password === "" || isSubmitting || isPending}
          onClick={async () => {
            downloading.current = downloadBeforeDeleting(
              form,
              download,
              password
            );
            await downloading.current;
          }}
          type="button"
          variant="outline"
        >
          <DownloadIcon aria-hidden data-icon="inline-start" />
          {m.account_delete_download()}
        </Button>
      )}
    </form.Subscribe>
  );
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
  const downloading = useRef<Promise<void>>(null);
  const form = useDeleteMeForm(downloading);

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
              <PasswordConfirmationField
                fields={{ password: "password" }}
                form={form}
              />
              {/* After the password: its link would take the dialog's first focus. */}
              <BackupsNotice />
              <form.DialogFooter>
                <DownloadMyDataButton downloading={downloading} form={form} />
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

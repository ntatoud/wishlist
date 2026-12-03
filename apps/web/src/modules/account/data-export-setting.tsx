import { DownloadIcon } from "lucide-react";

import { DataExportInput } from "@wishlist/contracts/auth/data-export";
import { schemaFormOptions, useAppForm } from "@wishlist/form";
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
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { useDownloadDataExport } from "#/modules/account/data-export-download.ts";
import { PasswordConfirmationField } from "#/modules/account/password-confirmation.tsx";

const emptyDataExport: typeof DataExportInput.Encoded = { password: "" };

const useDataExportForm = (controller: ResponsiveDialogController) => {
  const { download } = useDownloadDataExport();

  return useAppForm({
    ...schemaFormOptions(DataExportInput, emptyDataExport),
    onSubmit: async ({ value }) => {
      await download(value);
      controller.close();
    },
  });
};

/**
 * The Account row that downloads the User's Data export, behind a dialog that
 * says what the file holds and asks for the password again.
 */
export const DataExportSetting = () => {
  const controller = useResponsiveDialogController();
  const form = useDataExportForm(controller);

  return (
    <AccountSetting
      description={m.account_export_description()}
      label={m.account_export_label()}
    >
      <Button
        onClick={async () => {
          await controller.open();
        }}
        variant="outline"
      >
        <DownloadIcon aria-hidden data-icon="inline-start" />
        {m.account_export_open()}
      </Button>
      <ResponsiveDialog
        controller={controller}
        // Mounted while closed: each open starts with no password typed.
        onOpenChange={(open) => {
          if (open) {
            form.reset(emptyDataExport);
          }
        }}
      >
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {m.account_export_title()}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {m.account_export_summary()}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <form.AppForm>
            <form.Root className="flex flex-col gap-6">
              <PasswordConfirmationField
                fields={{ password: "password" }}
                form={form}
              />
              <form.DialogFooter>
                <form.SubmitButton>
                  {m.account_export_confirm()}
                </form.SubmitButton>
              </form.DialogFooter>
            </form.Root>
          </form.AppForm>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </AccountSetting>
  );
};

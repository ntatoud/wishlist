import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";
import { DownloadIcon } from "lucide-react";

import {
  DataExport,
  DataExportInput,
  dataExportFileName,
} from "@wishlist/contracts/auth/data-export";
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
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { downloadFile } from "#/modules/account/download-file.ts";
import {
  confirmedByPassword,
  renderPasswordField,
} from "#/modules/account/password-confirmation.tsx";

const decodeDataExportInput = Schema.decodeSync(DataExportInput);

// Back to the JSON the server sent, which the file holds as is.
const encodeDataExport = Schema.encodeSync(Schema.toCodecJson(DataExport));

const emptyDataExport: typeof DataExportInput.Encoded = { password: "" };

const JSON_INDENT = 2;

const useDataExportForm = (controller: ResponsiveDialogController) => {
  const exportMyData = useMutation(api.auth.exportMyData.mutationOptions());

  return useAppForm({
    ...schemaFormOptions(DataExportInput, emptyDataExport),
    onSubmit: async ({ value }) => {
      const dataExport = await confirmedByPassword(
        async () =>
          await exportMyData.mutateAsync({
            payload: decodeDataExportInput(value),
          }),
        m.account_export_failed()
      );

      downloadFile(
        dataExportFileName(dataExport),
        JSON.stringify(encodeDataExport(dataExport), null, JSON_INDENT),
        "application/json"
      );
      toast.success(m.account_exported());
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
              <form.AppField name="password">
                {renderPasswordField}
              </form.AppField>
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

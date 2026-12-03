import type { ReactNode } from "react";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import type { useEditForm } from "#/modules/app/use-edit-form.ts";

/** What the dialog uses of the form of `useEditForm`, whatever it edits: `reset` with no values. */
type EditForm = Pick<
  ReturnType<typeof useEditForm<never, unknown, unknown>>,
  "AppForm" | "DialogFooter" | "reset" | "Root" | "SubmitButton"
>;

/**
 * A dialog, or a sheet on a phone, around the form of `useEditForm`: its
 * fields are the children, and its footer ends with the submit button, after
 * any `actions`.
 */
export const EditDialog = ({
  actions,
  children,
  controller,
  description,
  form,
  submit,
  title,
}: {
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly controller: ResponsiveDialogController;
  readonly description?: string;
  readonly form: EditForm;
  readonly submit: string;
  readonly title: string;
}) => (
  <ResponsiveDialog
    controller={controller}
    // Mounted while closed: each open starts again from the form's default
    // values, which `useEditForm` keeps on the value as it is now.
    onOpenChange={(open) => {
      if (open) {
        form.reset();
      }
    }}
  >
    <ResponsiveDialogContent>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
        {description === undefined ? null : (
          <ResponsiveDialogDescription>
            {description}
          </ResponsiveDialogDescription>
        )}
      </ResponsiveDialogHeader>
      <form.AppForm>
        <form.Root className="flex flex-col gap-6">
          {children}
          <form.DialogFooter>
            {actions}
            <form.SubmitButton>{submit}</form.SubmitButton>
          </form.DialogFooter>
        </form.Root>
      </form.AppForm>
    </ResponsiveDialogContent>
  </ResponsiveDialog>
);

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

/** What the dialog uses of the form of `useEditForm`, whatever it edits. */
type EditForm<Values> = Pick<
  ReturnType<typeof useEditForm<Values, unknown, unknown>>,
  "AppForm" | "DialogFooter" | "reset" | "Root" | "SubmitButton"
>;

/**
 * A dialog, or a sheet on a phone, around the form of `useEditForm`: its
 * fields are the children, and its footer ends with the submit button, after
 * any `actions`.
 */
export const EditDialog = <Values,>({
  actions,
  children,
  controller,
  description,
  form,
  submit,
  title,
  values,
}: {
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly controller: ResponsiveDialogController;
  readonly description?: string;
  readonly form: EditForm<Values>;
  readonly submit: string;
  readonly title: string;
  /** What the form starts from on each open: the value as it is now. */
  readonly values: Values;
}) => (
  <ResponsiveDialog
    controller={controller}
    // Mounted while closed: each open starts from `values`, not from the last edit.
    onOpenChange={(open) => {
      if (open) {
        form.reset(values);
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

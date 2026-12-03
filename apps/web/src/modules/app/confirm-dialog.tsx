import { useMutation } from "@tanstack/react-query";
import type { UseMutationOptions } from "@tanstack/react-query";

import { AlertDialog, AlertDialogContent } from "@wishlist/ui/alert-dialog";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";

import { ConfirmPanel } from "#/modules/app/confirm-panel.tsx";
import type { ConfirmPanelProps } from "#/modules/app/confirm-panel.tsx";

/**
 * Asks before a destructive action, which its destructive button sends with
 * `variables`. The mutation's `onSuccess` closes it: a failed request leaves
 * it open.
 */
export const ConfirmDialog = <TData, TError, TVariables, TContext>({
  controller,
  mutation,
  variables,
  ...panel
}: ConfirmPanelProps & {
  readonly controller: AlertDialogController;
  readonly mutation: UseMutationOptions<TData, TError, TVariables, TContext>;
  readonly variables: TVariables;
}) => {
  // Held here, not in the content, which unmounts on close: a request still
  // under way keeps the button disabled when the dialog opens again.
  const run = useMutation(mutation);

  return (
    <AlertDialog controller={controller}>
      <AlertDialogContent>
        <ConfirmPanel
          {...panel}
          onConfirm={() => {
            run.mutate(variables);
          }}
          pending={run.isPending}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
};

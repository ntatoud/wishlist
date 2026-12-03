import { AlertDialog, AlertDialogContent } from "@wishlist/ui/alert-dialog";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";

import { ConfirmPanel } from "#/modules/app/confirm-panel.tsx";
import type { ConfirmPanelProps } from "#/modules/app/confirm-panel.tsx";

/** Asks before a destructive action, which its destructive button sends. */
export const ConfirmDialog = <TData, TError, TVariables, TContext>({
  controller,
  ...panel
}: ConfirmPanelProps<TData, TError, TVariables, TContext> & {
  readonly controller: AlertDialogController;
}) => (
  <AlertDialog controller={controller}>
    <AlertDialogContent>
      <ConfirmPanel {...panel} />
    </AlertDialogContent>
  </AlertDialog>
);

import { useMutation } from "@tanstack/react-query";
import type { UseMutationOptions } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { m } from "@wishlist/i18n/messages";
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@wishlist/ui/alert-dialog";

export interface ConfirmPanelProps<TData, TError, TVariables, TContext> {
  readonly title: ReactNode;
  readonly description: ReactNode;
  /** Shown between the description and the buttons, such as what goes with it. */
  readonly details?: ReactNode;
  /** The destructive button's words. */
  readonly confirm: ReactNode;
  /**
   * The request the button sends, with `variables`. Its `onSuccess` closes
   * the dialog: a failed request leaves it open.
   */
  readonly mutation: UseMutationOptions<TData, TError, TVariables, TContext>;
  readonly variables: TVariables;
  /** The button waits for something else too, such as what `details` reads. */
  readonly waiting?: boolean;
}

/**
 * The inside of an AlertDialog that asks before a destructive action: its
 * title, description, Cancel and the destructive button, which sends its
 * request. `ConfirmDialog` wraps it; render it alone in an
 * `AlertDialogContent` when its props are read only while the dialog is open.
 */
export const ConfirmPanel = <TData, TError, TVariables, TContext>({
  title,
  description,
  details,
  confirm,
  mutation,
  variables,
  waiting = false,
}: ConfirmPanelProps<TData, TError, TVariables, TContext>) => {
  const run = useMutation(mutation);

  // Details are a left-aligned block: the header lines up with them at every
  // width, and wraps plainly, since a balanced line breaks early and leaves
  // the dialog half empty.
  const withDetails = details !== undefined;

  return (
    <>
      <AlertDialogHeader
        className={withDetails ? "place-items-start text-left" : undefined}
      >
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription
          className={withDetails ? "text-wrap md:text-wrap" : undefined}
        >
          {description}
        </AlertDialogDescription>
      </AlertDialogHeader>
      {details}
      <AlertDialogFooter>
        <AlertDialogCancel>{m.common_cancel()}</AlertDialogCancel>
        <AlertDialogAction
          // Disabled while its request is under way, so it runs once.
          disabled={waiting || run.isPending}
          onClick={() => {
            run.mutate(variables);
          }}
          variant="destructive"
        >
          {confirm}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
};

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

export interface ConfirmPanelProps {
  readonly title: ReactNode;
  readonly description: ReactNode;
  /** Shown between the description and the buttons, such as what goes with it. */
  readonly details?: ReactNode;
  /** The destructive button's words. */
  readonly confirm: ReactNode;
}

/**
 * The inside of an AlertDialog that asks before a destructive action: its
 * title, description, Cancel and the destructive button. `ConfirmDialog`
 * wraps it; render it alone in an `AlertDialogContent` when its props are
 * read only while the dialog is open.
 */
export const ConfirmPanel = ({
  title,
  description,
  details,
  confirm,
  pending,
  onConfirm,
}: ConfirmPanelProps & {
  /** Its request is under way: the button waits for it, so it runs once. */
  readonly pending: boolean;
  readonly onConfirm: () => void;
}) => {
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
          disabled={pending}
          onClick={onConfirm}
          variant="destructive"
        >
          {confirm}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
};

import { m } from "@wishlist/i18n/messages";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@wishlist/ui/alert-dialog";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";

/**
 * Asks before deleting something: `onDelete` runs from its Delete button,
 * disabled while `deleting`.
 */
export const ConfirmDeleteDialog = ({
  controller,
  deleting,
  description,
  onDelete,
  title,
}: {
  readonly controller: AlertDialogController;
  readonly deleting: boolean;
  readonly description: string;
  readonly onDelete: () => void;
  readonly title: string;
}) => (
  <AlertDialog controller={controller}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{m.common_cancel()}</AlertDialogCancel>
        <AlertDialogAction
          disabled={deleting}
          onClick={onDelete}
          variant="destructive"
        >
          {m.common_delete()}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

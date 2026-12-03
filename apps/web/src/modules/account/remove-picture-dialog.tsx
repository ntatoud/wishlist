import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { User } from "@wishlist/contracts/auth/current-user";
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

import { api } from "#/lib/api.ts";
import { useUpdateCurrentUser } from "#/modules/auth/current-user.ts";

/**
 * Asks before removing the User's Profile picture: adding it back means
 * picking and cropping the image again. A failure shows above the buttons,
 * the dialog kept open to try again.
 */
export const RemovePictureDialog = ({
  user,
  controller,
}: {
  readonly user: typeof User.Type;
  readonly controller: AlertDialogController;
}) => {
  const [failed, setFailed] = useState(false);
  const updateCurrentUser = useUpdateCurrentUser();

  const remove = useMutation(
    api.profilePictures.remove.mutationOptions({
      onError: () => {
        setFailed(true);
      },
      onSuccess: async () => {
        controller.close();
        await updateCurrentUser({ ...user, pictureHash: null });
      },
    })
  );

  return (
    <AlertDialog
      controller={controller}
      // Each opening starts without the failure of the one before.
      onOpenChange={(open) => {
        if (open) {
          setFailed(false);
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {m.account_picture_remove_title()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {m.account_picture_remove_description()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failed ? (
          <p className="text-destructive text-sm" role="alert">
            {m.account_picture_remove_failed()}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>{m.common_cancel()}</AlertDialogCancel>
          <AlertDialogAction
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate({});
            }}
            variant="destructive"
          >
            {m.account_picture_remove()}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

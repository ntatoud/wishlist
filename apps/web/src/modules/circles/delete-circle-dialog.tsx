import type { QueryClient } from "@tanstack/react-query";
import { Schema } from "effect";

import type { Circle } from "@wishlist/contracts/circles/circle";
import { CircleNotFound } from "@wishlist/contracts/circles/circle";
import { m } from "@wishlist/i18n/messages";
import type { AlertDialogController } from "@wishlist/ui/alert-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { ConfirmDialog } from "#/modules/app/confirm-dialog.tsx";
import { removalOptions } from "#/modules/app/removal-options.ts";
import { refetchCircles } from "#/modules/circles/refetch-circles.ts";

const isNotFound = Schema.is(CircleNotFound);

/**
 * Asks before deleting the Circle, saying that its Friends stay and that a
 * Wishlist shared with it alone becomes Only me.
 */
export const DeleteCircleDialog = ({
  circle: { id, name },
  controller,
}: {
  readonly circle: Circle;
  readonly controller: AlertDialogController;
}) => {
  // Deleted, or already gone: either way the Circle is no more.
  const settle = async (context: { readonly client: QueryClient }) => {
    controller.close();
    toast.success(m.circles_deleted({ name }));
    await refetchCircles(context);
  };

  return (
    <ConfirmDialog
      confirm={m.circles_delete()}
      controller={controller}
      description={
        <>
          <span className="block">{m.circles_delete_friends()}</span>
          <span className="block">{m.circles_delete_audience()}</span>
        </>
      }
      mutation={api.circles.delete.mutationOptions(
        removalOptions({
          failed: m.circles_delete_failed({ name }),
          isGone: isNotFound,
          settle,
        })
      )}
      title={m.circles_delete_title({ name })}
      variables={{ params: { id } }}
    />
  );
};

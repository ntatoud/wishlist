import { useMutation } from "@tanstack/react-query";
import { useId } from "react";

import type { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import {
  isStaleRefusal,
  refetchFriendWishlists,
  staleRefusalMessage,
} from "#/modules/friends/friend-wishes.ts";
import { ReservationDialog } from "#/modules/friends/reservation-dialog.tsx";
import { WishCardBody } from "#/modules/wishlists/wish-card-body.tsx";

/** Who reserved the Wish, the caller named "you". */
const reservedBy = (reservation: NonNullable<FriendWish["reservation"]>) =>
  reservation.isMine
    ? m.friends_wish_reserved_by_you()
    : m.friends_wish_reserved_by({ name: reservation.reserver.displayName });

/** Cancel my Reservation of `wish`; refused because the page is out of date, the Wishlist is read again. */
const CancelButton = ({ wish }: { readonly wish: FriendWish }) => {
  const cancel = useMutation(
    api.wishlists.cancelReservation.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isStaleRefusal(error)) {
          toast.error(staleRefusalMessage(error));
          await refetchFriendWishlists(context);
        } else {
          toast.error(m.friends_wish_cancel_failed());
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        toast.success(m.friends_wish_cancelled_toast());
        await refetchFriendWishlists(context);
      },
    })
  );

  return (
    <Button
      disabled={cancel.isPending}
      onClick={() => {
        cancel.mutate({ params: { id: wish.id } });
      }}
      size="sm"
      variant="ghost"
    >
      {m.friends_wish_cancel()}
    </Button>
  );
};

/**
 * What the caller may do with the Wish: reserve it while nobody has, edit
 * the comment of or cancel their own Reservation; nothing on another's.
 */
const ReservationActions = ({
  ownerName,
  wish,
}: {
  readonly ownerName: string;
  readonly wish: FriendWish;
}) => {
  const dialog = useResponsiveDialogController();

  if (wish.reservation !== null && !wish.reservation.isMine) {
    return null;
  }

  const open = async () => {
    await dialog.open();
  };

  return (
    <div className="flex flex-wrap gap-2 px-3 pb-3">
      {wish.reservation === null ? (
        <Button className="flex-1" onClick={open} size="sm">
          {m.friends_wish_reserve()}
        </Button>
      ) : (
        <>
          <Button onClick={open} size="sm" variant="outline">
            {m.friends_wish_edit_comment()}
          </Button>
          <CancelButton wish={wish} />
        </>
      )}
      <ReservationDialog
        controller={dialog}
        ownerName={ownerName}
        wish={wish}
      />
    </div>
  );
};

/**
 * A Wish of a Friend's Wishlist as a card: its content, and, once reserved,
 * who reserved it and their comment; then what the caller may do with it.
 */
export const FriendWishCard = ({
  currency,
  ownerName,
  wish,
}: {
  readonly currency: string;
  readonly ownerName: string;
  readonly wish: FriendWish;
}) => {
  const titleId = useId();

  return (
    <li>
      <article
        aria-labelledby={titleId}
        className="bg-card flex h-full flex-col overflow-hidden rounded-2xl border"
      >
        <WishCardBody
          currency={currency}
          linkable
          titleId={titleId}
          wish={wish}
        >
          {wish.reservation !== null && (
            <span className="bg-muted mt-2 flex flex-col gap-0.5 rounded-lg px-2 py-1.5 text-xs">
              <span className="font-medium">
                {reservedBy(wish.reservation)}
              </span>
              {wish.reservation.comment !== null && (
                <span className="text-muted-foreground break-words">
                  {wish.reservation.comment}
                </span>
              )}
            </span>
          )}
        </WishCardBody>
        <ReservationActions ownerName={ownerName} wish={wish} />
      </article>
    </li>
  );
};

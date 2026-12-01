import { useMutation } from "@tanstack/react-query";
import { EllipsisIcon, PencilIcon, XIcon } from "lucide-react";
import { useId } from "react";

import type { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@wishlist/ui/menu";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import {
  isStaleRefusal,
  refetchFriendWishlists,
  settleStaleRefusal,
} from "#/modules/friends/friend-wishes.ts";
import { ReservationDialog } from "#/modules/friends/reservation-dialog.tsx";
import { WishCardBody } from "#/modules/wishlists/wish-card-body.tsx";

/** Who reserved the Wish, the caller named "you". */
const reservedBy = (reservation: NonNullable<FriendWish["reservation"]>) =>
  reservation.isMine
    ? m.friends_wish_reserved_by_you()
    : m.friends_wish_reserved_by({ name: reservation.reserver.displayName });

/**
 * The actions on my own Reservation, in a menu: edit its comment, or cancel
 * it. Refused because the page is out of date, the Wishlist is read again.
 */
const MyReservationMenu = ({
  ownerName,
  wish,
}: {
  readonly ownerName: string;
  readonly wish: FriendWish;
}) => {
  // The item opens the dialog, rendered outside the menu, through its
  // controller (ui-sdk: "Opening from a Menu Item").
  const edit = useResponsiveDialogController();

  const cancel = useMutation(
    api.wishlists.cancelReservation.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isStaleRefusal(error)) {
          await settleStaleRefusal(error, context);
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
    <>
      <Menu>
        <MenuTrigger
          render={
            <Button
              aria-label={m.friends_wish_reservation_menu()}
              className="relative z-10 -my-0.5 -mr-1"
              size="icon-xs"
              variant="ghost"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={async () => await edit.open()}>
            <PencilIcon aria-hidden />
            {m.friends_wish_edit_comment()}
          </MenuItem>
          <MenuItem
            destructive
            disabled={cancel.isPending}
            onSelect={() => {
              cancel.mutate({ params: { id: wish.id } });
            }}
          >
            <XIcon aria-hidden />
            {m.friends_wish_cancel()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <ReservationDialog controller={edit} ownerName={ownerName} wish={wish} />
    </>
  );
};

/** Who reserved the Wish and their comment; on my own, its menu. */
const ReservationNote = ({
  ownerName,
  reservation,
  wish,
}: {
  readonly ownerName: string;
  readonly reservation: NonNullable<FriendWish["reservation"]>;
  readonly wish: FriendWish;
}) => (
  <span className="bg-muted mt-2 flex items-start gap-1 rounded-lg px-2 py-1.5 text-xs">
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="font-medium">{reservedBy(reservation)}</span>
      {reservation.comment !== null && (
        <span className="text-muted-foreground break-words">
          {reservation.comment}
        </span>
      )}
    </span>
    {reservation.isMine && (
      <MyReservationMenu ownerName={ownerName} wish={wish} />
    )}
  </span>
);

/** Reserve a Wish nobody has reserved, through the dialog of its comment. */
const ReserveButton = ({
  ownerName,
  wish,
}: {
  readonly ownerName: string;
  readonly wish: FriendWish;
}) => {
  const dialog = useResponsiveDialogController();

  return (
    <div className="relative z-10 px-3 pb-3">
      <Button
        className="w-full"
        onClick={async () => {
          await dialog.open();
        }}
        size="sm"
      >
        {m.friends_wish_reserve()}
      </Button>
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
 * who reserved it and their comment, with a menu on my own; available, a
 * button to reserve it.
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
        className="bg-card relative flex h-full flex-col overflow-hidden rounded-2xl border"
      >
        <WishCardBody
          currency={currency}
          linkable
          titleId={titleId}
          wish={wish}
        >
          {wish.reservation !== null && (
            <ReservationNote
              ownerName={ownerName}
              reservation={wish.reservation}
              wish={wish}
            />
          )}
        </WishCardBody>
        {wish.reservation === null && (
          <ReserveButton ownerName={ownerName} wish={wish} />
        )}
      </article>
    </li>
  );
};

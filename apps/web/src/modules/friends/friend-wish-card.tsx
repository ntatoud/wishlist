import { useMutation } from "@tanstack/react-query";
import { EllipsisIcon, PencilIcon, XIcon } from "lucide-react";
import { useId } from "react";

import type { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { m } from "@wishlist/i18n/messages";
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@wishlist/ui/menu";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import {
  isStaleRefusal,
  refetchReservations,
  settleStaleRefusal,
} from "#/modules/friends/friend-wishes.ts";
import { ReservationDialog } from "#/modules/friends/reservation-dialog.tsx";
import { UpdatedSinceReserved } from "#/modules/reserved/updated-since-reserved.tsx";
import { WishCardBody } from "#/modules/wishlists/wish-card-body.tsx";

/** Who reserved the Wish, the caller named "you". */
const reservedBy = (reservation: NonNullable<FriendWish["reservation"]>) =>
  reservation.isMine
    ? m.friends_wish_reserved_by_you()
    : m.friends_wish_reserved_by({ name: reservation.reserver.displayName });

/**
 * My own Reservation's comment, the whole box the trigger of a menu to edit
 * it or cancel the Reservation. Refused because the page is out of date, the
 * Wishlist is read again.
 */
const MyReservation = ({
  comment,
  ownerName,
  wish,
}: {
  readonly comment: string | null;
  readonly ownerName: string;
  readonly wish: FriendWish;
}) => {
  const commentId = useId();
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
        await refetchReservations(context);
      },
    })
  );

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-describedby={comment === null ? undefined : commentId}
              aria-label={m.friends_wish_reservation_menu()}
              className="bg-muted hover:bg-muted/70 focus-visible:ring-ring/50 relative z-10 mt-2 flex w-full items-start gap-1 rounded-lg px-2 py-1.5 text-left text-xs outline-none focus-visible:ring-3"
              type="button"
            />
          }
        >
          {comment === null ? (
            <span className="text-muted-foreground min-w-0 flex-1">
              {m.friends_wish_reservation_menu()}
            </span>
          ) : (
            <span className="min-w-0 flex-1 break-words" id={commentId}>
              {comment}
            </span>
          )}
          <EllipsisIcon aria-hidden className="text-muted-foreground size-4" />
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

/** Who reserved the Wish, as a badge in the corner of its image. */
const ReservationBadge = ({
  reservation,
}: {
  readonly reservation: NonNullable<FriendWish["reservation"]>;
}) => (
  <Badge
    className="pointer-events-none absolute top-2 left-2 max-w-[calc(100%-1rem)] shadow-sm"
    variant={reservation.isMine ? "default" : "secondary"}
  >
    <span className="truncate">{reservedBy(reservation)}</span>
  </Badge>
);

/** The comment of a Reservation: mine opens its menu, another's is text. */
const ReservationComment = ({
  ownerName,
  reservation,
  wish,
}: {
  readonly ownerName: string;
  readonly reservation: NonNullable<FriendWish["reservation"]>;
  readonly wish: FriendWish;
}) => {
  if (reservation.isMine) {
    return (
      <>
        {reservation.updatedSinceReserved && (
          <span className="mt-2">
            <UpdatedSinceReserved />
          </span>
        )}
        <MyReservation
          comment={reservation.comment}
          ownerName={ownerName}
          wish={wish}
        />
      </>
    );
  }

  return (
    reservation.comment !== null && (
      <span className="bg-muted text-muted-foreground mt-2 rounded-lg px-2 py-1.5 text-xs break-words">
        {reservation.comment}
      </span>
    )
  );
};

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
 * a badge of who reserved it and their comment, the trigger of a menu on my
 * own; available, a button to reserve it.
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
            <ReservationComment
              ownerName={ownerName}
              reservation={wish.reservation}
              wish={wish}
            />
          )}
        </WishCardBody>
        {wish.reservation !== null && (
          <ReservationBadge reservation={wish.reservation} />
        )}
        {wish.reservation === null && (
          <ReserveButton ownerName={ownerName} wish={wish} />
        )}
      </article>
    </li>
  );
};

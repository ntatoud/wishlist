import { useMutation } from "@tanstack/react-query";
import { MessageSquareIcon, PencilIcon, XIcon } from "lucide-react";

import type {
  ReservedGroup,
  ReservedWish,
} from "@wishlist/contracts/wishlists/reserved";
import { formatPrice } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import {
  isStaleRefusal,
  refetchReservations,
  settleStaleRefusal,
} from "#/modules/friends/friend-wishes.ts";
import { ReservationDialog } from "#/modules/friends/reservation-dialog.tsx";
import { whyNotActive } from "#/modules/reserved/reserved-reasons.ts";
import { UpdatedSinceReserved } from "#/modules/reserved/updated-since-reserved.tsx";

type Owner = (typeof ReservedGroup.Type)["owner"];

type Reservation = typeof ReservedWish.Type;

/** The title of the Wish, a link when it has one, and its price. */
const Heading = ({ reservation }: { readonly reservation: Reservation }) => (
  <div className="flex items-baseline gap-2">
    {reservation.url === null ? (
      <span className="min-w-0 flex-1 font-medium break-words">
        {reservation.title}
      </span>
    ) : (
      <a
        className="min-w-0 flex-1 font-medium break-words underline-offset-4 hover:underline"
        href={reservation.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        {reservation.title}
      </a>
    )}
    {reservation.price !== null && (
      <span className="text-muted-foreground text-sm tabular-nums">
        {formatPrice(reservation.price, reservation.currency)}
      </span>
    )}
  </div>
);

/** The Owner's note, my comment, and whether the Wish changed since. */
const Details = ({ reservation }: { readonly reservation: Reservation }) => (
  <>
    {reservation.note !== null && (
      <p className="text-muted-foreground line-clamp-2 text-xs break-words">
        {reservation.note}
      </p>
    )}
    {reservation.comment !== null && (
      <p className="text-muted-foreground flex items-start gap-1 text-xs break-words italic">
        <MessageSquareIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
        <span className="min-w-0">{reservation.comment}</span>
      </p>
    )}
    {reservation.updatedSinceReserved && <UpdatedSinceReserved />}
  </>
);

/** An active Reservation: Edit comment and Cancel. */
const ActiveItem = ({
  owner,
  reservation,
}: {
  readonly owner: Owner;
  readonly reservation: Reservation;
}) => {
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
    <li className="flex flex-col gap-1 p-3">
      <Heading reservation={reservation} />
      <Details reservation={reservation} />
      <div className="mt-1 flex flex-wrap gap-2">
        <Button
          onClick={async () => {
            await edit.open();
          }}
          size="sm"
          variant="outline"
        >
          <PencilIcon aria-hidden />
          {m.friends_wish_edit_comment()}
        </Button>
        <Button
          disabled={cancel.isPending}
          onClick={() => {
            cancel.mutate({ params: { id: reservation.wishId } });
          }}
          size="sm"
          variant="ghost"
        >
          {m.friends_wish_cancel()}
        </Button>
      </div>
      <ReservationDialog
        controller={edit}
        ownerName={owner.displayName}
        wish={{
          id: reservation.wishId,
          reservation: { comment: reservation.comment },
          title: reservation.title,
        }}
      />
    </li>
  );
};

/** An archived Wish: why, and no action until the Owner restores it. */
const ArchivedItem = ({
  reason,
  reservation,
}: {
  readonly reason: string;
  readonly reservation: Reservation;
}) => (
  <li className="flex flex-col gap-1 p-3">
    <Heading reservation={reservation} />
    <p className="text-sm">{reason}</p>
    <Details reservation={reservation} />
  </li>
);

/** A deleted Wish or Wishlist, greyed out until I dismiss it. */
const DeletedItem = ({
  reason,
  reservation,
}: {
  readonly reason: string;
  readonly reservation: Reservation;
}) => {
  const dismiss = useMutation(
    api.wishlists.dismissReservation.mutationOptions({
      onError: async (_error, _variables, _onMutateResult, context) => {
        toast.error(m.reserved_dismiss_failed());
        await refetchReservations(context);
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        toast.success(m.reserved_dismissed_toast());
        await refetchReservations(context);
      },
    })
  );

  return (
    <li className="bg-muted/40 text-muted-foreground flex items-center gap-3 p-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm break-words">{reason}</p>
        {reservation.state._tag === "WishlistDeleted" && (
          <p className="text-xs break-words">{reservation.title}</p>
        )}
      </div>
      <Button
        aria-label={m.reserved_dismiss({ title: reservation.title })}
        disabled={dismiss.isPending}
        onClick={() => {
          dismiss.mutate({ params: { id: reservation.wishId } });
        }}
        size="icon-sm"
        variant="ghost"
      >
        <XIcon aria-hidden />
      </Button>
    </li>
  );
};

/**
 * One of my Reservations in Reserved: active, with Edit comment and Cancel;
 * archived, with the Owner's reason; deleted, greyed out with Dismiss.
 */
export const ReservedItem = ({
  owner,
  reservation,
}: {
  readonly owner: Owner;
  readonly reservation: Reservation;
}) => {
  const reason = whyNotActive(reservation, owner);

  if (reason === null) {
    return <ActiveItem owner={owner} reservation={reservation} />;
  }

  if (reservation.state._tag === "Archived") {
    return <ArchivedItem reason={reason} reservation={reservation} />;
  }

  return <DeletedItem reason={reason} reservation={reservation} />;
};

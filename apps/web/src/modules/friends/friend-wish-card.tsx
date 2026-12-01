import { useId } from "react";

import type { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { m } from "@wishlist/i18n/messages";

import { WishCardBody } from "#/modules/wishlists/wish-card-body.tsx";

/** Who reserved the Wish, the caller named "you". */
const reservedBy = (reservation: NonNullable<FriendWish["reservation"]>) =>
  reservation.isMine
    ? m.friends_wish_reserved_by_you()
    : m.friends_wish_reserved_by({ name: reservation.reserver.displayName });

/**
 * A Wish of a Friend's Wishlist as a card: its content, and, once reserved,
 * who reserved it and their comment.
 */
export const FriendWishCard = ({
  currency,
  wish,
}: {
  readonly currency: string;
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
      </article>
    </li>
  );
};

import { LinkIcon } from "lucide-react";
import { useId } from "react";

import type { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { formatPrice } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";

import { linkDomain } from "#/modules/wishlists/wish-display.ts";
import { WishImage } from "#/modules/wishlists/wish-image.tsx";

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
        <WishImage url={wish.imageUrl} />
        <div className="flex flex-1 flex-col gap-1 p-3">
          <h3
            className="line-clamp-2 text-sm leading-snug font-medium break-words"
            id={titleId}
          >
            {wish.title}
          </h3>
          {wish.note !== null && (
            <p className="text-muted-foreground line-clamp-2 text-xs break-words">
              {wish.note}
            </p>
          )}
          <div className="mt-auto flex min-w-0 flex-col gap-0.5 pt-2">
            {wish.price !== null && (
              <span className="font-heading font-semibold tabular-nums">
                {formatPrice(wish.price, currency)}
              </span>
            )}
            {wish.url !== null && (
              <a
                className="text-muted-foreground hover:text-foreground flex min-w-0 items-center gap-1 text-xs underline-offset-4 hover:underline"
                href={wish.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                <LinkIcon aria-hidden className="size-3 shrink-0" />
                <span className="truncate">{linkDomain(wish.url)}</span>
              </a>
            )}
          </div>
          {wish.reservation !== null && (
            <div className="bg-muted mt-2 flex flex-col gap-0.5 rounded-lg px-2 py-1.5 text-xs">
              <span className="font-medium">
                {reservedBy(wish.reservation)}
              </span>
              {wish.reservation.comment !== null && (
                <span className="text-muted-foreground break-words">
                  {wish.reservation.comment}
                </span>
              )}
            </div>
          )}
        </div>
      </article>
    </li>
  );
};

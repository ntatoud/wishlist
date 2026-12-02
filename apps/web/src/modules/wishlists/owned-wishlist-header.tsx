import { CalendarIcon, PlusIcon } from "lucide-react";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { formatDay } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { hasPassed } from "#/modules/wishlists/event-date.ts";
import { WishlistMenu } from "#/modules/wishlists/wishlist-menu.tsx";

/** The event date, marked past once it has passed. */
const EventDateLine = ({ eventDate }: { readonly eventDate: string }) => (
  <span className="flex items-center gap-1.5">
    <CalendarIcon aria-hidden className="size-3.5" />
    <time dateTime={eventDate}>{formatDay(eventDate)}</time>
    {hasPassed(eventDate) ? (
      <Badge variant="secondary">{m.wishlists_past()}</Badge>
    ) : null}
  </span>
);

/**
 * The Owner's Wishlist: its name, event date and currency, the menu to change
 * them and, on a wide screen, the button that adds a Wish (a phone has the
 * floating one).
 */
export const OwnedWishlistHeader = ({
  wishlist,
  onAdd,
}: {
  readonly wishlist: Wishlist;
  readonly onAdd: () => Promise<void>;
}) => (
  <PageHeader
    action={
      <>
        <WishlistMenu wishlist={wishlist} />
        <Button className="hidden md:inline-flex" onClick={onAdd}>
          <PlusIcon aria-hidden data-icon="inline-start" />
          {m.wishes_add()}
        </Button>
      </>
    }
    description={
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {wishlist.eventDate === null ? null : (
          <EventDateLine eventDate={wishlist.eventDate} />
        )}
        <span>{m.wishlists_prices_in({ currency: wishlist.currency })}</span>
      </span>
    }
    title={wishlist.name}
  />
);

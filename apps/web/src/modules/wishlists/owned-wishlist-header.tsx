import { RiAddLine, RiCalendarLine } from "@remixicon/react";
import { DateTime } from "effect";
import type { ReactNode } from "react";

import { isPastOn } from "@zenvie/contracts/wishlists/wishlist";
import type { Wishlist } from "@zenvie/contracts/wishlists/wishlist";
import { formatDay } from "@zenvie/i18n/format";
import { m } from "@zenvie/i18n/messages";
import { Badge } from "@zenvie/ui/badge";
import { Button } from "@zenvie/ui/button";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { AudienceLine } from "#/modules/wishlists/audience-line.tsx";
import { WishlistMenu } from "#/modules/wishlists/wishlist-menu.tsx";

/** The event date, marked past once it has passed. */
const EventDateLine = ({ eventDate }: { readonly eventDate: string }) => (
  <span className="flex items-center gap-1.5">
    <RiCalendarLine aria-hidden className="size-3.5" />
    <time dateTime={eventDate}>{formatDay(eventDate)}</time>
    {isPastOn(eventDate, DateTime.formatIsoDateUtc(DateTime.nowUnsafe())) ? (
      <Badge variant="secondary">{m.wishlists_past()}</Badge>
    ) : null}
  </span>
);

/**
 * The Owner's Wishlist: `back` left of its name, its event date, currency and
 * Audience, the menu to change them and, on a wide screen, the button that
 * adds a Wish (a phone has the floating one).
 */
export const OwnedWishlistHeader = ({
  back,
  wishlist,
  onAdd,
}: {
  readonly back?: ReactNode;
  readonly wishlist: Wishlist;
  readonly onAdd: () => Promise<void>;
}) => (
  <PageHeader
    action={
      <>
        <WishlistMenu wishlist={wishlist} />
        <Button className="hidden md:inline-flex" onClick={onAdd}>
          <RiAddLine aria-hidden data-icon="inline-start" />
          {m.wishes_add()}
        </Button>
      </>
    }
    back={back}
    description={
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {wishlist.eventDate === null ? null : (
          <EventDateLine eventDate={wishlist.eventDate} />
        )}
        <span>{m.wishlists_prices_in({ currency: wishlist.currency })}</span>
        <AudienceLine audience={wishlist.audience} />
      </span>
    }
    title={wishlist.name}
  />
);

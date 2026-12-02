import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import { buttonVariants } from "@wishlist/ui/button";

/** The way back from one Wishlist to the list of them, above its header. */
export const BackToWishlists = () => (
  <Link
    className={buttonVariants({
      className: "-my-2 -ml-2 self-start",
      size: "sm",
      variant: "ghost",
    })}
    to="/"
  >
    <ChevronLeftIcon aria-hidden data-icon="inline-start" />
    {m.wishlists_page_title()}
  </Link>
);

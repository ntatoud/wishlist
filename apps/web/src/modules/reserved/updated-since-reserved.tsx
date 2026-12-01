import { SparklesIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";

/** The Owner changed the Wish after my Reservation: told only to me. */
export const UpdatedSinceReserved = () => (
  <span className="text-primary flex items-center gap-1 text-xs">
    <SparklesIcon aria-hidden className="size-3 shrink-0" />
    {m.reserved_updated()}
  </span>
);

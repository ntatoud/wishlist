import { RiSparklingLine } from "@remixicon/react";

import { m } from "@zenvie/i18n/messages";

/** The Owner changed the Wish after my Reservation: told only to me. */
export const UpdatedSinceReserved = () => (
  <span className="text-primary flex items-center gap-1 text-xs">
    <RiSparklingLine aria-hidden className="size-3 shrink-0" />
    {m.reserved_updated()}
  </span>
);

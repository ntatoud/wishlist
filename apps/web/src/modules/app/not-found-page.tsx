import { MapPinOffIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";

import { DeadEnd } from "#/modules/app/dead-end.tsx";

/** In place of a page no route matches: the 404 page. */
export const NotFoundPage = () => (
  <DeadEnd
    back={m.app_not_found_back()}
    description={m.app_not_found_description()}
    icon={<MapPinOffIcon aria-hidden />}
    title={m.app_not_found_title()}
  />
);

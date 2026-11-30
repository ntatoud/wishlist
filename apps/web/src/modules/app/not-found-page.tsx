import { Link } from "@tanstack/react-router";
import { MapPinOffIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

/** In place of a page no route matches: the 404 page. */
export const NotFoundPage = () => (
  <div className="flex flex-1 flex-col">
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <MapPinOffIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>{m.app_not_found_title()}</EmptyTitle>
        <EmptyDescription>{m.app_not_found_description()}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link className="text-sm underline underline-offset-4" to="/">
          {m.app_not_found_back()}
        </Link>
      </EmptyContent>
    </Empty>
  </div>
);

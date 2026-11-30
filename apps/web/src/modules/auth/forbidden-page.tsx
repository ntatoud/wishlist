import { Link } from "@tanstack/react-router";
import { ShieldXIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

/** In place of a page the signed-in User lacks the Permission for. */
export const ForbiddenPage = () => (
  <div className="flex flex-col">
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldXIcon />
        </EmptyMedia>
        <EmptyTitle>{m.auth_forbidden_title()}</EmptyTitle>
        <EmptyDescription>{m.auth_forbidden_description()}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link className="text-sm underline underline-offset-4" to="/">
          {m.auth_forbidden_back()}
        </Link>
      </EmptyContent>
    </Empty>
  </div>
);

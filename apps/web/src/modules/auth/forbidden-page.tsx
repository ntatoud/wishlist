import { Link } from "@tanstack/react-router";
import { ShieldXIcon } from "lucide-react";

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
        <EmptyTitle>You may not open this page</EmptyTitle>
        <EmptyDescription>
          Your account does not hold the Permission it requires.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link className="text-sm underline underline-offset-4" to="/">
          Back to your Wishlist
        </Link>
      </EmptyContent>
    </Empty>
  </div>
);

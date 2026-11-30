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
  <main className="mx-auto flex w-full max-w-xl flex-col p-8">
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
          Back to your wishlist
        </Link>
      </EmptyContent>
    </Empty>
  </main>
);

import { Link2OffIcon } from "lucide-react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

import { PublicLayout } from "#/modules/auth/public-layout.tsx";

/** A token no Invite link holds: never existed, or regenerated away. */
export const InviteNotFoundPage = () => (
  <PublicLayout>
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Link2OffIcon aria-hidden />
        </EmptyMedia>
        <EmptyTitle>This link no longer works</EmptyTitle>
        <EmptyDescription>
          Ask the person who sent it for their new one.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </PublicLayout>
);

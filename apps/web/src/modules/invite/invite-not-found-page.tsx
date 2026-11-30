import { Link2OffIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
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
        <EmptyTitle>{m.invite_dead_title()}</EmptyTitle>
        <EmptyDescription>{m.invite_dead_description()}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </PublicLayout>
);

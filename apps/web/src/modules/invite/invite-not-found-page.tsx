import { Link2OffIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";

import { DeadEnd } from "#/modules/app/dead-end.tsx";
import { PublicLayout } from "#/modules/auth/public-layout.tsx";

/** A token no Invite link holds: never existed, or regenerated away. */
export const InviteNotFoundPage = () => (
  <PublicLayout>
    <DeadEnd
      back={m.app_not_found_back()}
      className="p-0"
      description={m.invite_dead_description()}
      icon={<Link2OffIcon aria-hidden />}
      title={m.invite_dead_title()}
    />
  </PublicLayout>
);

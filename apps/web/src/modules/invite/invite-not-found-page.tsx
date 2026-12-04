import { RiLinkUnlinkM } from "@remixicon/react";

import { m } from "@zenvie/i18n/messages";

import { DeadEnd } from "#/modules/app/dead-end.tsx";
import { PublicLayout } from "#/modules/auth/public-layout.tsx";

/** A token no Invite link holds: never existed, or regenerated away. */
export const InviteNotFoundPage = () => (
  <PublicLayout framed={false}>
    <DeadEnd
      back={m.app_not_found_back()}
      description={m.invite_dead_description()}
      icon={<RiLinkUnlinkM aria-hidden />}
      title={m.invite_dead_title()}
    />
  </PublicLayout>
);

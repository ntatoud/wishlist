import { RiGroupLine, RiLockLine, RiUserFollowLine } from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { cn } from "cn";

import type { OwnedAudience } from "@zenvie/contracts/wishlists/audience";
import { m } from "@zenvie/i18n/messages";

/** How many Friends a Some lets in, each once, in words. */
const someSummary = (friendCount: number): string =>
  friendCount === 1
    ? m.wishlists_audience_some_one()
    : m.wishlists_audience_some_many({ count: friendCount });

interface Line {
  readonly Icon: RemixiconComponentType;
  readonly text: string;
}

const lineOf = (audience: typeof OwnedAudience.Type): Line => {
  if (audience.kind === "all-friends") {
    return { Icon: RiGroupLine, text: m.wishlists_audience_all_friends() };
  }

  if (audience.kind === "only-me") {
    return { Icon: RiLockLine, text: m.wishlists_audience_only_me() };
  }

  return {
    Icon: RiUserFollowLine,
    text: someSummary(audience.friendCount),
  };
};

/** Who sees the Wishlist, for its Owner: on its card and in its header. */
export const AudienceLine = ({
  audience,
  className,
}: {
  readonly audience: typeof OwnedAudience.Type;
  /** Its text size, which differs on a card and on the page. */
  readonly className?: string;
}) => {
  const { Icon, text } = lineOf(audience);

  return (
    <span className={cn("flex items-center gap-1.5", className)}>
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {text}
    </span>
  );
};

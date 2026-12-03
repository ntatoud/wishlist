import { cn } from "cn";
import { LockIcon, UsersIcon, UserRoundCheckIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { Audience } from "@wishlist/contracts/wishlists/audience";
import { m } from "@wishlist/i18n/messages";

/** `count` in words: the `one` message for 1, the `many` one otherwise. */
const counted = (
  count: number,
  one: () => string,
  many: (params: { count: number }) => string
): string => (count === 1 ? one() : many({ count }));

const circleCount = (count: number): string =>
  counted(
    count,
    m.wishlists_audience_circles_one,
    m.wishlists_audience_circles_many
  );

const friendCount = (count: number): string =>
  counted(
    count,
    m.wishlists_audience_friends_one,
    m.wishlists_audience_friends_many
  );

/** A Some in short: how many Circles and Friends it names, never who. */
const someSummary = (circles: number, friends: number): string => {
  if (circles === 0) {
    return m.wishlists_audience_some_of({ who: friendCount(friends) });
  }

  if (friends === 0) {
    return m.wishlists_audience_some_of({ who: circleCount(circles) });
  }

  return m.wishlists_audience_some_both({
    circles: circleCount(circles),
    friends: friendCount(friends),
  });
};

interface Line {
  readonly Icon: LucideIcon;
  readonly text: string;
}

const lineOf = (audience: typeof Audience.Type): Line => {
  if (audience.kind === "all-friends") {
    return { Icon: UsersIcon, text: m.wishlists_audience_all_friends() };
  }

  if (audience.kind === "only-me") {
    return { Icon: LockIcon, text: m.wishlists_audience_only_me() };
  }

  return {
    Icon: UserRoundCheckIcon,
    text: someSummary(audience.circleIds.length, audience.friendIds.length),
  };
};

/** Who sees the Wishlist, for its Owner: on its card and in its header. */
export const AudienceLine = ({
  audience,
  className,
}: {
  readonly audience: typeof Audience.Type;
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

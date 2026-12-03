import type { ComponentProps } from "react";

import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";

import type { Mark } from "#/modules/app/sprout-picture.ts";
import { sproutPicture } from "#/modules/app/sprout-picture.ts";

// Whole class names, so Tailwind finds them.
const MARK_BACKGROUNDS: Record<Mark, string> = {
  "mark-1": "bg-(--mark-1)",
  "mark-2": "bg-(--mark-2)",
  "mark-3": "bg-(--mark-3)",
  "mark-4": "bg-(--mark-4)",
};

/**
 * A User's mark: their generated Sprouts picture, seeded by their id, so a
 * rename keeps it. Decorative: the display name beside it names the User.
 * Takes their picture hash for the Profile picture (#215), which will win
 * over it once it lands.
 */
export const UserMark = ({
  pictureHash: _pictureHash,
  userId,
  ...props
}: Omit<ComponentProps<typeof Avatar>, "children"> & {
  readonly pictureHash: string | null;
  readonly userId: string;
}) => {
  const { mark, src } = sproutPicture(userId);

  return (
    <Avatar {...props}>
      <AvatarFallback>
        <img
          alt=""
          className={`size-full rounded-full ${MARK_BACKGROUNDS[mark]}`}
          src={src}
        />
      </AvatarFallback>
    </Avatar>
  );
};

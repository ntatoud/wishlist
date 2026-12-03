import type { ComponentProps } from "react";

import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";

import { sproutPicture } from "#/modules/app/sprout-picture.ts";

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
}) => (
  <Avatar {...props}>
    <AvatarFallback>
      <img
        alt=""
        className="size-full rounded-full"
        src={sproutPicture(userId)}
      />
    </AvatarFallback>
  </Avatar>
);

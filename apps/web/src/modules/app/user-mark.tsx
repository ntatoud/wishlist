import type { ComponentProps } from "react";

import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";

/**
 * A User's mark: the first letter of their display name. Takes their id and
 * picture hash for the Profile picture (#215), unused until it lands.
 */
export const UserMark = ({
  displayName,
  pictureHash: _pictureHash,
  userId: _userId,
  ...props
}: Omit<ComponentProps<typeof Avatar>, "children"> & {
  readonly displayName: string;
  readonly pictureHash: string | null;
  readonly userId: string;
}) => (
  <Avatar {...props}>
    <AvatarFallback>{displayName.slice(0, 1)}</AvatarFallback>
  </Avatar>
);

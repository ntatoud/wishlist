import type { Circle } from "@wishlist/contracts/circles/circle";

import { friendCount } from "#/modules/circles/friend-count.ts";

/** A Circle as an option of `field.Checkboxes`: its name, and how many Friends it holds under it. */
export const circleOption = (circle: Circle) => ({
  description: friendCount(circle.friendCount),
  label: circle.name,
  value: circle.id,
});

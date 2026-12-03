import type { Friend } from "@wishlist/contracts/friends/friend";
import { m } from "@wishlist/i18n/messages";

import { UserMark } from "#/modules/app/user-mark.tsx";

/**
 * A Friend as an option of `field.Checkboxes`: their mark, their display name,
 * and their Handle under it. `value` is what the field holds for them.
 */
export const friendOption = (
  { displayName, handle, id, pictureHash }: Friend,
  value: string
) => ({
  description: m.common_handle({ handle }),
  label: displayName,
  media: <UserMark aria-hidden pictureHash={pictureHash} userId={id} />,
  value,
});

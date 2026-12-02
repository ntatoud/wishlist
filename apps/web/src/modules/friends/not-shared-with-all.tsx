import { LockIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";

/**
 * Tells a Friend that the Owner's Wishlist is not shared with all of the
 * Owner's Friends. It names no Circle and nobody else: an Audience must not
 * leak. The text size comes from the parent.
 */
export const NotSharedWithAll = ({ name }: { readonly name: string }) => (
  <span className="text-muted-foreground flex items-center gap-1.5">
    <LockIcon aria-hidden className="size-3.5 shrink-0" />
    {m.friends_wishlist_not_shared_with_all({ name })}
  </span>
);

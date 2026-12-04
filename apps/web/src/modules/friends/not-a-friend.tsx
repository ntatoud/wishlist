import { RiUserForbidLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";
import { buttonVariants } from "@zenvie/ui/button";

import { EmptyState } from "#/modules/app/empty-state.tsx";

/** No User has this Handle, or they are not the User's Friend: the same page for both. */
export const NotAFriend = () => (
  <EmptyState
    action={
      <Link className={buttonVariants({ variant: "outline" })} to="/friends">
        {m.friends_back()}
      </Link>
    }
    className="flex-1"
    description={m.friends_wishlist_not_found_description()}
    icon={<RiUserForbidLine aria-hidden />}
    title={m.friends_wishlist_not_found_title()}
  />
);

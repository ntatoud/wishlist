import { Link } from "@tanstack/react-router";
import { UserXIcon } from "lucide-react";

import { m } from "@wishlist/i18n/messages";
import { buttonVariants } from "@wishlist/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@wishlist/ui/empty";

/** No User has this Handle, or they are not the User's Friend: the same page for both. */
export const NotAFriend = () => (
  <Empty className="flex-1">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <UserXIcon aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{m.friends_wishlist_not_found_title()}</EmptyTitle>
      <EmptyDescription>
        {m.friends_wishlist_not_found_description()}
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Link className={buttonVariants({ variant: "outline" })} to="/friends">
        {m.friends_wishlist_not_found_back()}
      </Link>
    </EmptyContent>
  </Empty>
);

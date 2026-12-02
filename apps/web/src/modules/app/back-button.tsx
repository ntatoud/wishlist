import { createLink } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { buttonVariants } from "@wishlist/ui/button";

type BackAnchorProps = Omit<
  ComponentProps<"a">,
  "aria-label" | "children" | "className"
> & {
  /** Where it leads, for a screen reader: the arrow alone says nothing. */
  readonly label: string;
};

// Pulled left by its padding, so the arrow lines up with the page's edge.
const BackAnchor = ({ label, ...props }: BackAnchorProps) => (
  <a
    {...props}
    aria-label={label}
    className={buttonVariants({
      className: "-ml-2",
      size: "icon-sm",
      variant: "ghost",
    })}
  >
    <ArrowLeftIcon aria-hidden className="size-5" />
  </a>
);

/**
 * An arrow to the page above this one, left of a page's title. A router link:
 * `to` and its `params` are typed against the routes, and it preloads on intent.
 */
export const BackButton = createLink(BackAnchor);

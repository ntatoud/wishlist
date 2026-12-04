import { RiArrowLeftLine } from "@remixicon/react";
import { createLink, useCanGoBack, useRouter } from "@tanstack/react-router";
import type { ComponentProps, MouseEvent } from "react";

import { m } from "@zenvie/i18n/messages";
import { buttonVariants } from "@zenvie/ui/button";

type BackAnchorProps = Omit<
  ComponentProps<"a">,
  "aria-label" | "children" | "className"
> & {
  /**
   * The page `to` opens, for a screen reader: the arrow alone says nothing.
   * Going back, where it leads is unknown: it is named Back instead.
   */
  readonly label: string;
  /**
   * Shows `label` next to the arrow, where an arrow alone is too quiet (a page
   * with no app around it). The text stays `label` going back too: switching it
   * to Back would flash as the history moves before the page leaves.
   */
  readonly withText?: boolean;
};

// A plain click: a modified one (a new tab, a download) keeps the link's own behaviour.
const isPlainClick = (event: MouseEvent) =>
  event.button === 0 &&
  !(event.metaKey || event.altKey || event.ctrlKey || event.shiftKey);

// Pulled left by its padding, so the arrow lines up with the page's edge.
const BackAnchor = ({
  href,
  label,
  onClick,
  withText = false,
  ...props
}: BackAnchorProps) => {
  const canGoBack = useCanGoBack();
  const { history } = useRouter();

  const goBack = (event: MouseEvent<HTMLAnchorElement>) => {
    // Preventing the default stops the router's link from navigating too.
    if (canGoBack && isPlainClick(event)) {
      event.preventDefault();
      history.back();
    }

    onClick?.(event);
  };

  const arrowName = canGoBack ? m.common_back() : label;

  return (
    <a
      {...props}
      // With its text, the text names it.
      aria-label={withText ? undefined : arrowName}
      // Always there: the router's link gives it.
      href={href}
      className={buttonVariants({
        className: withText ? "-ml-2 self-start" : "-ml-2",
        size: withText ? "sm" : "icon-sm",
        variant: "ghost",
      })}
      onClick={goBack}
    >
      <RiArrowLeftLine
        aria-hidden
        className={withText ? "size-4" : "size-5"}
        data-icon={withText ? "inline-start" : undefined}
      />
      {withText && label}
    </a>
  );
};

/**
 * An arrow left of a page's title, back to the page the User came from. With
 * none in this tab's history (a page opened from a link), it opens `to`, the
 * page above. A router link: `to` and its `params` are typed against the
 * routes, it preloads on intent, and its `href` opens `to` in a new tab.
 */
export const BackButton = createLink(BackAnchor);

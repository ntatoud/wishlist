import { cn } from "cn";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MoreHorizontalIcon,
} from "lucide-react";
import type { ComponentProps, ReactElement } from "react";

import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";

function Pagination({
  className,
  ...props
}: ComponentProps<"nav">): ReactElement {
  return (
    <nav
      role="navigation"
      aria-label={m.ui_pagination()}
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  );
}

function PaginationContent({
  className,
  ...props
}: ComponentProps<"ul">): ReactElement {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  );
}

function PaginationItem({ ...props }: ComponentProps<"li">): ReactElement {
  return <li data-slot="pagination-item" {...props} />;
}

interface CurrentLink {
  readonly variant: "outline" | "ghost";
  readonly "aria-current"?: "page";
}

function currentLink(isActive: boolean | undefined): CurrentLink {
  if (isActive === true) {
    return { "aria-current": "page", variant: "outline" };
  }

  return { variant: "ghost" };
}

function PaginationLink({
  className,
  isActive,
  size = "icon",
  ...props
}: PaginationLinkProps): ReactElement {
  const { variant, ...current } = currentLink(isActive);

  return (
    <Button
      variant={variant}
      size={size}
      className={cn(className)}
      render={
        <a
          {...current}
          data-slot="pagination-link"
          data-active={isActive}
          {...props}
        />
      }
    />
  );
}

function PaginationPrevious({
  className,
  text = m.ui_previous(),
  ...props
}: ComponentProps<typeof PaginationLink> & { text?: string }): ReactElement {
  return (
    <PaginationLink
      aria-label={m.ui_previous_page()}
      size="default"
      className={cn("pl-2!", className)}
      {...props}
    >
      <ChevronLeftIcon data-icon="inline-start" />
      <span className="hidden sm:block">{text}</span>
    </PaginationLink>
  );
}

function PaginationNext({
  className,
  text = m.ui_next(),
  ...props
}: ComponentProps<typeof PaginationLink> & { text?: string }): ReactElement {
  return (
    <PaginationLink
      aria-label={m.ui_next_page()}
      size="default"
      className={cn("pr-2!", className)}
      {...props}
    >
      <span className="hidden sm:block">{text}</span>
      <ChevronRightIcon data-icon="inline-end" />
    </PaginationLink>
  );
}

function PaginationEllipsis({
  className,
  ...props
}: ComponentProps<"span">): ReactElement {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "flex size-9 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <MoreHorizontalIcon />
      <span className="sr-only">{m.ui_more_pages()}</span>
    </span>
  );
}

export type PaginationLinkProps = {
  isActive?: boolean;
} & Pick<ComponentProps<typeof Button>, "size"> &
  ComponentProps<"a">;

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};

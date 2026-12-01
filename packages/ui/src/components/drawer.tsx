"use client";

import {
  createDrawerController,
  DrawerBackdrop as DrawerBackdropPrimitive,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription as DrawerDescriptionPrimitive,
  DrawerTitle as DrawerTitlePrimitive,
} from "@ui-sdk/react/drawer";
import { cn } from "cn";
import { useState } from "react";
import type {
  ComponentProps,
  FocusEvent,
  ReactElement,
  ReactNode,
} from "react";

/** Room left above a field and its label when the drawer brings it into view, as ui-sdk leaves around the control. */
const revealMargin = 16;

/**
 * Scrolls the label of a newly focused field into view. ui-sdk then reveals only the control, and finds it already
 * in view; it runs after this, as a listener on the content while this one captures.
 */
function revealLabel(event: FocusEvent<HTMLDivElement>): void {
  const body = event.currentTarget;

  const field =
    event.target instanceof Element
      ? event.target.closest("[data-slot=field]")
      : null;

  if (!field || !body.contains(field)) {
    return;
  }

  const visibleTop = Math.max(
    body.getBoundingClientRect().top,
    body.ownerDocument.defaultView?.visualViewport?.offsetTop ?? 0
  );

  const delta = field.getBoundingClientRect().top - revealMargin - visibleTop;

  if (delta < 0) {
    body.scrollBy({ top: delta });
  }
}

/**
 * Pads the content by how far its bottom ends up under the part of the screen you can see while the on-screen
 * keyboard is up. ui-sdk ends its viewport where it estimates the keyboard starts, and on some phones (Chrome on a
 * Pixel) that estimate falls short: the card then sat under the keyboard. The bottom of the content stays where
 * ui-sdk puts it whatever the padding, so the measure does not feed back into itself.
 */
function padOverKeyboard(
  content: HTMLDivElement | null
): (() => void) | undefined {
  const view = content?.ownerDocument.defaultView;
  const visual = view?.visualViewport;

  const viewport = content?.closest<HTMLElement>("[data-slot=drawer-viewport]");

  if (!content || !view || !visual || !viewport) {
    return undefined;
  }

  let frame = 0;

  const measure = (): void => {
    if (!Object.hasOwn(viewport.dataset, "keyboard")) {
      content.style.removeProperty("--keyboard-shortfall");

      return;
    }

    const visibleBottom = visual.offsetTop + visual.height;

    const shortfall = Math.max(
      0,
      Math.round(content.getBoundingClientRect().bottom - visibleBottom)
    );

    // Only on a change: the content's own style is watched.
    if (
      content.style.getPropertyValue("--keyboard-shortfall") !==
      `${shortfall}px`
    ) {
      content.style.setProperty("--keyboard-shortfall", `${shortfall}px`);
    }
  };

  // A frame later, once ui-sdk has placed the content again from its own resize observer, and after the slides it
  // plays as the keyboard moves or the content resizes, which shift the content on their way.
  const measureAtRest = (): void => {
    view.cancelAnimationFrame(frame);
    frame = view.requestAnimationFrame(() => {
      frame = view.requestAnimationFrame(() => {
        const slides: Promise<Animation>[] = [];

        for (const animation of [
          ...viewport.getAnimations(),
          ...content.getAnimations(),
        ]) {
          // Not the ones that follow a scroll on a touch screen, which never finish.
          if (animation.timeline instanceof DocumentTimeline) {
            slides.push(animation.finished);
          }
        }

        void Promise.allSettled(slides).then(measure);
      });
    });
  };

  // ui-sdk marks its viewport with `data-keyboard` and `--keyboard-inset` as the keyboard moves, and places the
  // content with its `top` on a touch screen.
  const marks = new MutationObserver(measureAtRest);
  const resizes = new ResizeObserver(measureAtRest);

  marks.observe(viewport, { attributeFilter: ["data-keyboard", "style"] });
  marks.observe(content, { attributeFilter: ["style"] });
  resizes.observe(viewport);
  visual.addEventListener("resize", measureAtRest);
  visual.addEventListener("scroll", measureAtRest);

  return () => {
    view.cancelAnimationFrame(frame);
    marks.disconnect();
    resizes.disconnect();
    visual.removeEventListener("resize", measureAtRest);
    visual.removeEventListener("scroll", measureAtRest);
  };
}

/** A card that rises from the bottom of the screen; `Sheet` is the full-height panel from a side. */
function DrawerContent({
  className,
  children,
  ...props
}: Omit<
  ComponentProps<typeof DrawerContentPrimitive>,
  "className" | "children"
> & {
  className?: string | undefined;
  children?: ReactNode;
}): ReactElement {
  return (
    <>
      <DrawerBackdropPrimitive className="fixed inset-0 size-full bg-black/30 supports-backdrop-filter:backdrop-blur-sm" />
      {/* On a touch screen ui-sdk places the content with `position: absolute` in a viewport 120px taller than the
          screen: a margin there moves nothing and `100%` reaches under the bottom edge. So the content is a clear
          frame whose padding keeps the card off the bottom edge (the home indicator of an iPhone, or the on-screen
          keyboard), and its height follows the part of the screen you can see. */}
      <DrawerContentPrimitive
        className={cn(
          "flex max-h-[calc(var(--visual-viewport-height,100dvh)-6rem)] w-full flex-col px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] outline-none in-data-keyboard:max-h-[calc(var(--visual-viewport-height)-0.75rem)] in-data-keyboard:pb-[calc(0.75rem+var(--keyboard-shortfall,0px))]"
        )}
        ref={padOverKeyboard}
        {...props}
      >
        <div
          data-slot="drawer-card"
          className={cn(
            "bg-popover text-popover-foreground ring-foreground/5 dark:ring-foreground/10 flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-4xl pt-3 text-sm shadow-xl ring-1",
            className
          )}
        >
          <div
            aria-hidden
            className="bg-muted mx-auto h-1.5 w-12 shrink-0 rounded-full"
          />
          {/* Scrolls, so that the drawer can bring a focused field into view. */}
          <div
            data-slot="drawer-body"
            className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pt-3 pb-6"
            onFocusCapture={revealLabel}
          >
            {children}
          </div>
        </div>
      </DrawerContentPrimitive>
    </>
  );
}

function DrawerHeader({
  className,
  ...props
}: ComponentProps<"div">): ReactElement {
  return (
    <div
      data-slot="drawer-header"
      className={cn("flex flex-col gap-1.5 text-center", className)}
      {...props}
    />
  );
}

/** Stacks its buttons, the last on top, like `DialogFooter` on a phone: one footer serves both. */
function DrawerFooter({
  className,
  ...props
}: ComponentProps<"div">): ReactElement {
  return (
    <div
      data-slot="drawer-footer"
      className={cn("mt-auto flex flex-col-reverse gap-2", className)}
      {...props}
    />
  );
}

function DrawerTitle({
  className,
  ...props
}: Omit<ComponentProps<typeof DrawerTitlePrimitive>, "className"> & {
  className?: string | undefined;
}): ReactElement {
  return (
    <DrawerTitlePrimitive
      className={cn(
        "font-heading text-base leading-none font-medium",
        className
      )}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: Omit<ComponentProps<typeof DrawerDescriptionPrimitive>, "className"> & {
  className?: string | undefined;
}): ReactElement {
  return (
    <DrawerDescriptionPrimitive
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
};

/** The controller of a drawer its component creates once: open it from a menu item or any code (ui-sdk controllers). */
function useDrawerController(): DrawerController {
  return useState(createDrawerController)[0];
}

/** What `useDrawerController` gives: pass it to `Drawer` and call its `open()`. */
type DrawerController = ReturnType<typeof createDrawerController>;

export { useDrawerController };

export type { DrawerController };

export { Drawer, DrawerClose, DrawerTrigger } from "@ui-sdk/react/drawer";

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
import type { ComponentProps, ReactElement, ReactNode } from "react";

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
      {/* Floats above the bottom edge, clear of the home indicator of an iPhone, which `viewport-fit=cover` puts
          under it. */}
      <DrawerContentPrimitive
        className={cn(
          "bg-popover text-popover-foreground ring-foreground/5 dark:ring-foreground/10 mx-2 mb-[max(0.5rem,env(safe-area-inset-bottom))] flex max-h-[calc(100dvh-6rem)] w-[calc(100%-1rem)] flex-col gap-6 rounded-4xl p-6 pt-3 text-sm shadow-xl ring-1 outline-none",
          className
        )}
        {...props}
      >
        <div
          aria-hidden
          className="bg-muted mx-auto h-1.5 w-12 shrink-0 rounded-full"
        />
        {children}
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

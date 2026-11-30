"use client";

import { Toast, ToastRegion } from "@ui-sdk/react/toast";
import type { ReactElement } from "react";

import { ToastCloseButton } from "#/lib/toast-close-button.tsx";
import { ToastText } from "#/lib/toast-text.tsx";

/**
 * Where the toasts of `toast()` show, stacked at the top center of the page, in reach and in sight on a phone: render it once, near the root.
 * The stack follows the variables ui-sdk sets on the region and each toast (`--toast-index`, `--toast-height`...).
 */
function Toaster(): ReactElement {
  return (
    <ToastRegion
      side="top"
      align="center"
      className="top-4 h-(--toast-front-height) w-[min(356px,calc(100vw-2rem))] data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*12px)]"
    >
      {() => (
        <Toast className="bg-popover text-popover-foreground absolute inset-x-0 top-0 z-[calc(100-var(--toast-index))] flex h-(--toast-height) translate-x-(--toast-swipe-x,0px) translate-y-[calc(var(--y)+var(--toast-swipe-y,0px))] scale-[calc(1-var(--toast-index)*0.05)] items-start gap-3 overflow-hidden rounded-2xl border p-4 text-sm shadow-lg transition-[translate,scale,opacity,height] duration-400 select-none [--y:calc(var(--toast-index)*12px)] not-data-front:not-data-expanded:h-(--toast-front-height) data-ending-style:opacity-0 data-expanded:scale-100 data-expanded:[--y:calc(var(--toast-offset)+var(--toast-index)*12px)] data-starting-style:transition-none data-starting-style:not-data-front:opacity-0 data-starting-style:data-front:[--y:-100%] data-swiping:transition-none motion-reduce:transition-opacity">
          <ToastText />
          <ToastCloseButton />
        </Toast>
      )}
    </ToastRegion>
  );
}

export { Toaster };

export { toast } from "@ui-sdk/react/toast";

import { cn } from "cn";

import { GiftMark, Logo } from "@wishlist/brand/logo";
import { m } from "@wishlist/i18n/messages";

/**
 * Where each gift floats, how big and how it leans: the recipe of `Backdrop`
 * (`src/modules/app/backdrop.tsx`), sized for 1200×630 and kept clear of the
 * logo and the tagline.
 */
const GIFTS = [
  "top-1/10 left-1/12 text-8xl -rotate-12",
  "top-1/12 left-1/3 text-5xl rotate-6",
  "top-1/8 right-1/4 text-6xl -rotate-6",
  "top-1/6 right-1/12 text-9xl rotate-12",
  "bottom-1/6 left-1/20 text-7xl rotate-6",
  "bottom-1/12 left-1/4 text-6xl -rotate-12",
  "bottom-1/10 right-1/4 text-5xl rotate-12",
  "bottom-1/8 right-1/20 text-8xl -rotate-6",
] as const;

/**
 * The picture a link to the app shows where it is shared, rendered by Takumi
 * (`render-open-graph-image.tsx`) with the app's own stylesheet: write it with
 * the theme's classes, as any screen. Takumi lays it out with flexbox only,
 * and draws no `color-mix()`: fade a color with `opacity-*` on its own layer,
 * not with `bg-x/10`. Light on dark (`primary`), as the app's icon is.
 */
export const OpenGraphImage = () => (
  <div className="bg-primary text-primary-foreground relative isolate flex size-full flex-col items-center justify-center gap-10 overflow-hidden text-center font-sans">
    <div className="bg-primary-foreground absolute -top-40 -left-40 size-96 rounded-full opacity-10 blur-3xl" />
    <div className="bg-primary-foreground absolute -right-40 -bottom-40 size-96 rounded-full opacity-5 blur-3xl" />
    {GIFTS.map((gift) => (
      <div className={cn("absolute flex opacity-10", gift)} key={gift}>
        <GiftMark />
      </div>
    ))}
    <div className="relative isolate flex">
      <div className="bg-primary-foreground absolute inset-0 -z-10 scale-125 rounded-full opacity-15 blur-3xl" />
      <Logo className="text-9xl" label={m.common_app_name()} />
    </div>
    <span className="max-w-3xl text-4xl leading-snug font-medium tracking-tight text-balance opacity-60">
      {m.app_description()}
    </span>
  </div>
);

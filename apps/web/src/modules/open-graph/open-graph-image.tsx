import { cn } from "cn";

import { GiftMark, LIGHT_GIFT_COLORS, Logo } from "@wishlist/brand/logo";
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
 * not with `bg-x/10`. On the page's background, as the app looks in light: the
 * gift takes literal colors, as Takumi draws an SVG without the theme.
 */
export const OpenGraphImage = () => (
  <div className="bg-background text-foreground relative isolate flex size-full flex-col items-center justify-center gap-10 overflow-hidden text-center font-sans">
    {GIFTS.map((gift) => (
      <div
        className={cn("text-primary absolute flex opacity-10", gift)}
        key={gift}
      >
        <GiftMark />
      </div>
    ))}
    <Logo
      className="text-9xl"
      giftColors={LIGHT_GIFT_COLORS}
      label={m.common_app_name()}
    />
    <span className="max-w-3xl text-4xl leading-snug font-medium tracking-tight text-balance opacity-60">
      {m.app_description()}
    </span>
  </div>
);

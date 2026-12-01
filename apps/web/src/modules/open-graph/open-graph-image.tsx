import {
  CakeSliceIcon,
  CoffeeIcon,
  Flower2Icon,
  GiftIcon,
  HeartIcon,
  MusicIcon,
  PartyPopperIcon,
  SparklesIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Logo } from "@wishlist/brand/logo";
import { m } from "@wishlist/i18n/messages";

/** A small gift idea floating around the logo: where it sits, in pixels of the image, and how it leans. */
interface Floating {
  readonly icon: LucideIcon;
  readonly left: number;
  readonly rotate: number;
  readonly size: number;
  readonly top: number;
}

// Kept to the edges, clear of the logo and the tagline in the middle.
const FLOATING: readonly Floating[] = [
  { icon: GiftIcon, left: 120, rotate: -12, size: 104, top: 70 },
  { icon: HeartIcon, left: 330, rotate: 8, size: 72, top: 40 },
  { icon: MusicIcon, left: 790, rotate: -6, size: 76, top: 50 },
  { icon: SparklesIcon, left: 990, rotate: 10, size: 96, top: 90 },
  { icon: CoffeeIcon, left: 70, rotate: 9, size: 84, top: 430 },
  { icon: Flower2Icon, left: 280, rotate: -8, size: 76, top: 500 },
  { icon: CakeSliceIcon, left: 860, rotate: 7, size: 80, top: 500 },
  { icon: PartyPopperIcon, left: 1030, rotate: -10, size: 100, top: 400 },
];

// Opacity on layers, not a `/10` color: Takumi draws no `color-mix()`.
const FloatingTile = ({ icon: Icon, left, rotate, size, top }: Floating) => (
  <div
    className="absolute top-(--tile-top) left-(--tile-left) flex size-(--tile-size) rotate-(--tile-rotate) items-center justify-center"
    style={{
      "--tile-left": `${left}px`,
      "--tile-rotate": `${rotate}deg`,
      "--tile-size": `${size}px`,
      "--tile-top": `${top}px`,
    }}
  >
    <div className="bg-primary-foreground absolute inset-0 rounded-3xl opacity-10" />
    <Icon
      className="opacity-70"
      size={Math.round(size * 0.46)}
      strokeWidth={1.75}
    />
  </div>
);

/**
 * The picture a link to the app shows where it is shared, rendered by Takumi
 * (`render-open-graph-image.tsx`) with the app's own stylesheet: write it with
 * the theme's classes, as any screen. Takumi lays it out with flexbox only.
 * Drawn on `primary` as the app's icon is: light on dark, where a feed of
 * white previews makes it stand out.
 */
export const OpenGraphImage = () => (
  <div className="bg-primary text-primary-foreground relative flex size-full flex-col items-center justify-center gap-10 text-center font-sans">
    {FLOATING.map((floating) => (
      <FloatingTile key={floating.icon.displayName} {...floating} />
    ))}
    <Logo className="text-9xl" label={m.common_app_name()} />
    <span className="max-w-3xl text-4xl leading-snug font-medium tracking-tight text-balance opacity-60">
      {m.app_description()}
    </span>
  </div>
);

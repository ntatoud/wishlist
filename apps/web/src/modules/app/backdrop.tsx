import { GiftMark } from "@wishlist/brand/logo";

/** Where each gift floats, how big, and when its bob starts, so no two move together. */
const GIFTS = [
  {
    className: "top-1/12 left-1/12 text-5xl -rotate-12",
    delay: "float-delay-0",
  },
  {
    className: "top-1/5 right-1/10 text-7xl rotate-12",
    delay: "float-delay-2",
  },
  { className: "top-1/2 left-1/20 text-4xl rotate-6", delay: "float-delay-4" },
  {
    className: "bottom-1/6 right-1/12 text-5xl -rotate-6",
    delay: "float-delay-1",
  },
  {
    className: "bottom-1/12 left-1/4 text-6xl rotate-12",
    delay: "float-delay-5",
  },
] as const;

/**
 * The scenery behind a page with no app around it: two soft glows in the
 * colors of the logo, and from `sm` gifts floating at the edges (on a phone
 * they would sit behind the fields). It fills the nearest
 * positioned ancestor, under its content (which `isolate`s it).
 */
export const Backdrop = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
  >
    <div className="bg-logo-bow/10 absolute -top-32 -left-32 size-96 rounded-full blur-3xl" />
    <div className="bg-logo-box/5 absolute -right-32 -bottom-32 size-96 rounded-full blur-3xl" />
    {GIFTS.map((gift) => (
      <div
        className={`absolute hidden opacity-10 sm:block ${gift.className}`}
        key={gift.className}
      >
        <GiftMark className={`motion-safe:animate-float ${gift.delay}`} />
      </div>
    ))}
  </div>
);

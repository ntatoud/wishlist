import { useNavigate } from "@tanstack/react-router";
import {
  BookmarkCheckIcon,
  EyeOffIcon,
  GiftIcon,
  UsersIcon,
} from "lucide-react";
import { useState } from "react";

import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";

/** The Tour's slides, in order. Their words are messages, called at render time. */
const SLIDES = [
  {
    description: m.tour_wishlists_description,
    icon: GiftIcon,
    id: "wishlists",
    title: m.tour_wishlists_title,
  },
  {
    description: m.tour_friends_description,
    icon: UsersIcon,
    id: "friends",
    title: m.tour_friends_title,
  },
  {
    description: m.tour_reservations_description,
    icon: BookmarkCheckIcon,
    id: "reservations",
    title: m.tour_reservations_title,
  },
  {
    description: m.tour_secret_wishes_description,
    icon: EyeOffIcon,
    id: "secret-wishes",
    title: m.tour_secret_wishes_title,
  },
] as const;

const LAST = SLIDES.length - 1;

const dotClass = (current: boolean) =>
  `h-2 rounded-full transition-[width,background-color] duration-300 ${current ? "bg-primary w-6" : "bg-primary/25 w-2"}`;

/**
 * The Tour, offered right after Sign-up: four slides on what the app offers.
 * Skip, on every slide, and Done, on the last, go on to `redirect`, in place of
 * the Tour, so browser Back does not bring it back. Nothing records whether the
 * User took it.
 */
export const TourPage = ({ redirect }: { readonly redirect: string }) => {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index] ?? SLIDES[0];
  const Icon = slide.icon;

  const leave = async () => {
    await navigate({ href: redirect, replace: true });
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground text-sm tabular-nums">
          {m.tour_progress({ current: index + 1, total: SLIDES.length })}
        </p>
        <Button onClick={leave} size="sm" variant="ghost">
          {m.tour_skip()}
        </Button>
      </div>
      <div
        key={index}
        className="motion-safe:animate-rise flex flex-col items-center gap-6 text-center"
      >
        <div className="relative isolate py-4">
          <div className="bg-logo-bow/25 absolute inset-0 -z-10 scale-125 rounded-full blur-2xl" />
          <div className="bg-card text-primary ring-primary/15 flex size-24 -rotate-6 items-center justify-center rounded-3xl shadow-lg ring-1">
            <Icon aria-hidden className="size-11" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            {slide.title()}
          </h1>
          <p className="text-muted-foreground text-pretty">
            {slide.description()}
          </p>
        </div>
      </div>
      <div aria-hidden className="flex justify-center gap-2">
        {SLIDES.map((shown, position) => (
          <span key={shown.id} className={dotClass(position === index)} />
        ))}
      </div>
      {index === LAST ? (
        <Button onClick={leave} size="lg">
          {m.tour_done()}
        </Button>
      ) : (
        <Button
          onClick={() => {
            setIndex(index + 1);
          }}
          size="lg"
        >
          {m.tour_next()}
        </Button>
      )}
    </div>
  );
};

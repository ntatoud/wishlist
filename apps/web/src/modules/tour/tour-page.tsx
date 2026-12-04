import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";

import { TOUR_SCENES } from "#/modules/tour/tour-scenes.tsx";

/** The Tour's slides, in order. Their words are messages, called at render time. */
const SLIDES = [
  {
    description: m.tour_wishlists_description,
    id: "wishlists",
    title: m.tour_wishlists_title,
  },
  {
    description: m.tour_friends_description,
    id: "friends",
    title: m.tour_friends_title,
  },
  {
    description: m.tour_reservations_description,
    id: "reservations",
    title: m.tour_reservations_title,
  },
  {
    description: m.tour_secret_wishes_description,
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
  const Scene = TOUR_SCENES[slide.id];

  const leave = async () => {
    await navigate({ href: redirect, replace: true });
  };

  return (
    <div className="flex flex-1 flex-col gap-8">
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
        className="motion-safe:animate-rise flex flex-1 flex-col items-center justify-center gap-8 text-center"
      >
        {/* The app as it will look, with sample data: the title and description say it. */}
        <div
          aria-hidden
          className="relative isolate flex w-full justify-center py-4 text-left"
          inert
        >
          <div className="bg-logo-bow/25 absolute inset-0 -z-10 scale-110 rounded-full blur-3xl" />
          <Scene />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">
            {slide.title()}
          </h1>
          <p className="text-muted-foreground text-lg text-pretty">
            {slide.description()}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-6">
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
    </div>
  );
};

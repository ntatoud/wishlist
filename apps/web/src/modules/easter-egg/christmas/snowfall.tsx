import { useEffect } from "react";
import type { ReactNode } from "react";

import {
  createFlake,
  drawnX,
  fall,
  flakeCount,
  steadyRate,
} from "#/modules/easter-egg/christmas/snow.ts";
import type { Flake } from "#/modules/easter-egg/christmas/snow.ts";

const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sizes the canvas to the window, sharp on a dense screen. */
const fit = (element: HTMLCanvasElement) => {
  const { devicePixelRatio: ratio, innerHeight, innerWidth } = window;

  if (
    element.width === innerWidth * ratio &&
    element.height === innerHeight * ratio
  ) {
    return;
  }

  element.width = innerWidth * ratio;
  element.height = innerHeight * ratio;
  element.getContext("2d")?.setTransform(ratio, 0, 0, ratio, 0, 0);
};

/**
 * Snow drawn on a canvas, outside React. A fall adds flakes at once; a steady
 * snow adds a few each second while a page asks for it. Frames are drawn only
 * while a flake falls or a steady snow goes on.
 */
const createSnowfall = () => {
  /** The canvases on the page, the last one drawn on: two pages may each bring one. */
  let canvases: HTMLCanvasElement[] = [];
  const current = () => canvases.at(-1) ?? null;
  let flakes: Flake[] = [];
  let frame: number | null = null;
  /** The pages asking for a steady snow: two at once snow no harder. */
  let steady = 0;
  /** The part of a flake a steady snow owes, carried to the next frame. */
  let owed = 0;

  const draw = (previous: number) => (now: number) => {
    const canvas = current();
    const context = canvas?.getContext("2d");

    if (canvas === null || context === undefined || context === null) {
      frame = null;

      return;
    }

    fit(canvas);
    const { innerHeight: height, innerWidth: width } = window;
    // At most a tenth of a second at once: a tab in the background stops the frames.
    const seconds = Math.min(0.1, (now - previous) / 1000);
    flakes = fall(flakes, seconds, height);

    if (steady > 0) {
      owed += steadyRate(width) * seconds;
      const added = Math.floor(owed);
      owed -= added;
      flakes = [
        ...flakes,
        ...Array.from({ length: added }, () =>
          createFlake(width, { above: 20 })
        ),
      ];
    }

    context.clearRect(0, 0, width, height);
    // `text-snow` gives the canvas the theme's snow, resolved for its scheme.
    context.fillStyle = getComputedStyle(canvas).color;

    for (const flake of flakes) {
      context.globalAlpha = 0.5 + flake.radius / 9;
      context.beginPath();
      context.arc(drawnX(flake), flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
    }

    frame =
      flakes.length > 0 || steady > 0 ? requestAnimationFrame(draw(now)) : null;
  };

  const start = () => {
    if (current() !== null && !reducedMotion()) {
      frame ??= requestAnimationFrame(draw(performance.now()));
    }
  };

  return {
    /** A canvas's ref: draws on it until React removes it. */
    attach: (element: HTMLCanvasElement) => {
      canvases = [...canvases, element];

      // A page that asked for a steady snow before the canvas was there.
      if (steady > 0) {
        start();
      }

      return () => {
        canvases = canvases.filter((each) => each !== element);

        if (canvases.length === 0 && frame !== null) {
          cancelAnimationFrame(frame);
          frame = null;
        }
      };
    },
    letItSnow: () => {
      const canvas = current();

      if (canvas === null || reducedMotion()) {
        return;
      }

      fit(canvas);
      flakes = [
        ...flakes,
        ...Array.from({ length: flakeCount(window.innerWidth) }, () =>
          createFlake(window.innerWidth)
        ),
      ];
      start();
    },
    /** Snows lightly until the returned function is called: the flakes already falling land. */
    snowSteadily: () => {
      steady += 1;
      start();

      return () => {
        steady -= 1;
      };
    },
  };
};

/** The snow that falls in front of the page, at a celebration: `Snowfall` gives it its canvas. */
const burst = createSnowfall();

/** The light snow behind a page a visitor stops on: `SteadySnow` gives it its canvas. */
const background = createSnowfall();

/**
 * Starts a fall of snow over the page. Nothing without a `Snowfall` on the
 * page, which the Christmas theme's Feature flag puts there: call it freely.
 */
export const { letItSnow } = burst;

/**
 * Snow over the page, from `letItSnow`: a canvas above everything that lets
 * every tap through, and draws only while snow falls. Not under a reduced
 * motion.
 */
export const Snowfall = ({ children }: { readonly children: ReactNode }) => (
  <>
    {children}
    <canvas
      aria-hidden
      className="text-snow pointer-events-none fixed inset-0 z-50 size-full"
      ref={burst.attach}
    />
  </>
);

/**
 * A light snow that goes on while it is on the page, for the pages a visitor
 * stops on (Sign-in, Sign-up, a dead end): on a canvas behind the page's
 * content, under its fields and text. Not under a reduced motion.
 */
export const SteadySnow = () => {
  useEffect(() => background.snowSteadily(), []);

  return (
    <canvas
      aria-hidden
      className="text-snow pointer-events-none fixed inset-0 -z-10 size-full"
      ref={background.attach}
    />
  );
};

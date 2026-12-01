/** A snowflake: where it is, in CSS pixels, how big, and how it falls. */
export interface Flake {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** Down, in px/s. */
  readonly speed: number;
  /** The sway: how far, in px, and where in its swing it starts. */
  readonly sway: number;
  readonly phase: number;
}

/** How many flakes a fall adds, for a screen of `width` CSS pixels. */
export const flakeCount = (width: number): number =>
  Math.round(Math.min(160, Math.max(60, width / 6)));

/**
 * A flake above the top of a `width`-wide screen, so it falls in from out of
 * sight: at most `above` pixels above it. A fall spreads its flakes a screen's
 * width above, so they arrive over a few seconds.
 */
export const createFlake = (
  width: number,
  {
    above = width,
    random = Math.random,
  }: { readonly above?: number; readonly random?: () => number } = {}
): Flake => {
  const radius = 1.5 + random() * 3;

  return {
    phase: random() * Math.PI * 2,
    radius,
    // Bigger flakes, nearer, fall faster.
    speed: 40 + radius * 20 + random() * 30,
    sway: 8 + random() * 16,
    x: random() * width,
    y: -radius - random() * above,
  };
};

/** How many flakes a second a steady snow adds, for a screen of `width` CSS pixels: a light fall. */
export const steadyRate = (width: number): number => Math.max(6, width / 60);

/** Each flake `seconds` later; a flake past the bottom of a `height`-tall screen is gone. */
export const fall = (
  flakes: readonly Flake[],
  seconds: number,
  height: number
): Flake[] =>
  flakes.flatMap((flake) => {
    const y = flake.y + flake.speed * seconds;

    return y - flake.radius < height ? [{ ...flake, y }] : [];
  });

/** Where a flake is drawn across, its sway added: it drifts as it falls. */
export const drawnX = (flake: Flake): number =>
  flake.x + Math.sin(flake.phase + flake.y / 60) * flake.sway;

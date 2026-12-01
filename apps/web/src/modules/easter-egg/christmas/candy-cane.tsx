import { cn } from "cn";
import { useId } from "react";

/** The cane's line: the stick, then the hook, as one stroke. */
const CANE = "M10 49V16a6.5 6.5 0 0 1 13 0v4";

/** The shine down the stick and round the start of the hook. */
const SHINE = "M8.6 46.5V16.5a8 8 0 0 1 2.9-6.2";

/** The colors of a cane: its white, and its stripes. */
interface CandyCaneColors {
  readonly candy: string;
  readonly stripe: string;
}

/**
 * The cane in the Christmas theme's light colors. Literal colors, for a
 * renderer that draws an SVG apart from the page's CSS (the Open Graph
 * image's), where the theme cannot reach its parts.
 */
// oxlint-disable-next-line shadcn/no-raw-colors
export const LIGHT_CANDY_CANE_COLORS: CandyCaneColors = {
  candy: "#fffdf8",
  stripe: "#c2152f",
};

/**
 * A candy cane, white with red stripes that wind around it, a shine down its
 * side, and a soft shadow, for the Christmas Open Graph image: in literal
 * `colors`, which its renderer draws without the page's CSS. Decorative.
 */
export const CandyCane = ({
  className,
  colors,
}: {
  readonly className?: string;
  readonly colors: CandyCaneColors;
}) => {
  const id = useId();
  const stripes = `${id}-stripes`;
  const shadow = `${id}-shadow`;

  return (
    <svg
      aria-hidden
      className={cn("pointer-events-none h-14 w-8", className)}
      fill="none"
      strokeLinecap="round"
      viewBox="0 0 30 54"
    >
      <defs>
        {/* Diagonal bands, which read as stripes winding around the stick. */}
        <pattern
          height="6"
          id={stripes}
          patternTransform="rotate(35)"
          patternUnits="userSpaceOnUse"
          width="6"
        >
          <rect fill={colors.candy} height="6" width="6" />
          <rect fill={colors.stripe} height="6" width="2.6" />
        </pattern>
        <filter height="140%" id={shadow} width="200%" x="-50%" y="-20%">
          {/* A shadow reads as darkness on any background: not a color of the theme. */}
          <feDropShadow
            dx="0.8"
            dy="1.4"
            // oxlint-disable-next-line shadcn/no-raw-colors
            floodColor="#000"
            floodOpacity="0.28"
            stdDeviation="1"
          />
        </filter>
      </defs>
      <g filter={`url(#${shadow})`}>
        <path d={CANE} stroke={`url(#${stripes})`} strokeWidth="6.5" />
        {/* oxlint-disable-next-line shadcn/no-raw-colors */}
        <path d={SHINE} stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" />
      </g>
    </svg>
  );
};

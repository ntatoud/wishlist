import { useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";

/** How far left a row is dragged before letting go swipes it away. */
const SWIPE_DISTANCE = 96;

/** How far a finger moves before the row follows it, not a tap. */
const DRAG_SLOP = 8;

interface Drag {
  readonly x: number;
  readonly y: number;
  dragging: boolean;
}

/**
 * Swipes a row away to the left with a finger, then calls `onSwiped`, which
 * answers whether the row went; one that stays slides back. A mouse leaves it
 * be, it has the row's × button. A drag that starts upright is a scroll, left
 * to the page. A tap after a drag opens nothing.
 */
export const useSwipeAway = (onSwiped: () => Promise<boolean>) => {
  const [offset, setOffset] = useState(0);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);

  const reset = () => {
    drag.current = null;
    setOffset(0);
  };

  const slideBackUnlessRemoved = async () => {
    if (!(await onSwiped())) {
      reset();
    }
  };

  return {
    handlers: {
      onClickCapture: (event: MouseEvent) => {
        if (dragged.current) {
          dragged.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      },
      onPointerCancel: reset,
      onPointerDown: (event: PointerEvent) => {
        if (event.pointerType === "mouse") {
          return;
        }

        dragged.current = false;
        drag.current = { dragging: false, x: event.clientX, y: event.clientY };
      },
      onPointerMove: (event: PointerEvent) => {
        const { current } = drag;

        if (current === null) {
          return;
        }

        const dx = event.clientX - current.x;
        const dy = event.clientY - current.y;

        if (!current.dragging) {
          if (Math.abs(dy) > Math.abs(dx)) {
            drag.current = null;

            return;
          }

          if (Math.abs(dx) < DRAG_SLOP) {
            return;
          }

          // A touch pointer stays with the row it started on: no capture needed.
          current.dragging = true;
          dragged.current = true;
        }

        setOffset(Math.min(0, dx));
      },
      // From the pointer, not `offset`: the last move may not have rendered yet.
      onPointerUp: (event: PointerEvent) => {
        const { current } = drag;

        if (
          current?.dragging === true &&
          event.clientX - current.x <= -SWIPE_DISTANCE
        ) {
          drag.current = null;
          void slideBackUnlessRemoved();

          return;
        }

        reset();
      },
    },
    /** How far left the row is dragged, in pixels: 0 or less. */
    offset,
  };
};

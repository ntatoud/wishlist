/**
 * The way in to the snow, loaded with every page while the snow itself loads
 * only with the Christmas theme (`snowfall.tsx`): its canvas, once mounted,
 * answers here.
 */
let fall: (() => void) | null = null;

/** Starts a fall of snow over the page; nothing outside the Christmas theme. Call it freely. */
export const letItSnow = (): void => {
  fall?.();
};

/** `letItSnow` calls `answer` until the returned function is called. */
export const answerLetItSnow = (answer: () => void): (() => void) => {
  fall = answer;

  return () => {
    if (fall === answer) {
      fall = null;
    }
  };
};

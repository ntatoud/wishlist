import { Avatar, Style } from "@dicebear/core/lite";
import sprouts from "@dicebear/styles/sprouts.json";

// The lite entry skips DiceBear's validation: the style and options are ours.
const style = new Style(sprouts);

// The theme's marks (`--mark-1` to `-4` in `@wishlist/brand/theme.css`) a picture sits on.
const MARKS = ["mark-1", "mark-2", "mark-3", "mark-4"] as const;

export type Mark = (typeof MARKS)[number];

/** A User's generated picture, drawn on no background, and the mark the page paints behind it. */
interface SproutPicture {
  readonly mark: Mark;
  readonly src: string;
}

// The server renders for every User: keep the most recent pictures, not one per id ever seen.
const MAX_PICTURES = 500;
const pictures = new Map<string, SproutPicture>();

// A polynomial string hash, kept under a prime so it stays exact: the same mark for the same
// id on the server and in the browser.
const HASH_BASE = 31;
const HASH_MODULUS = 1_000_003;

const markOf = (userId: string): Mark => {
  let hash = 0;

  for (const char of userId) {
    hash = (hash * HASH_BASE + (char.codePointAt(0) ?? 0)) % HASH_MODULUS;
  }

  return MARKS[hash % MARKS.length] ?? MARKS[0];
};

/**
 * A User's generated picture, a Sprouts flower pot, as a data URI: the same for the same id on
 * the server and in the browser, so a rename keeps it and hydration matches. Still, and drawn
 * here, never fetched from DiceBear. Its background is left to the page, a CSS variable the
 * picture cannot read, so the mark follows the theme (the Christmas one too).
 */
export const sproutPicture = (userId: string): SproutPicture => {
  const known = pictures.get(userId);

  if (known !== undefined) {
    // Moved to the end, so the oldest entry is the least recently used.
    pictures.delete(userId);
    pictures.set(userId, known);

    return known;
  }

  const picture: SproutPicture = {
    mark: markOf(userId),
    src: new Avatar(style, {
      animation: false,
      backgroundColor: [],
      idRandomization: false,
      seed: userId,
    }).toDataUri(),
  };

  pictures.set(userId, picture);

  if (pictures.size > MAX_PICTURES) {
    const [oldest] = pictures.keys();

    if (oldest !== undefined) {
      pictures.delete(oldest);
    }
  }

  return picture;
};

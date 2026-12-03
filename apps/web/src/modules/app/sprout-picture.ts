import { Avatar, Style } from "@dicebear/core/lite";
import sprouts from "@dicebear/styles/sprouts.json";

// The lite entry skips DiceBear's validation: the style and options are ours.
const style = new Style(sprouts);

// The theme's fixed colours (`@wishlist/brand/theme.css`: --chart-1, -3, -4 and -5), in hex as
// DiceBear wants them. The picture keeps them in both schemes, and each reads on either page.
const BACKGROUNDS = ["#213bdb", "#7d95ff", "#00a4ac", "#1e275f"] as const;

const pictures = new Map<string, string>();

/**
 * A User's generated picture, a Sprouts flower pot, as a data URI: the same for the same id on
 * the server and in the browser, so a rename keeps it and hydration matches. Still, and drawn
 * here, never fetched from DiceBear.
 */
export const sproutPicture = (userId: string): string => {
  const known = pictures.get(userId);

  if (known !== undefined) {
    return known;
  }

  const picture = new Avatar(style, {
    animation: false,
    backgroundColor: BACKGROUNDS,
    idRandomization: false,
    seed: userId,
  }).toDataUri();

  pictures.set(userId, picture);

  return picture;
};

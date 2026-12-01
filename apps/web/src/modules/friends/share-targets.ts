interface ShareContent {
  readonly message: string;
  readonly url: string;
}

/** The message as sent: the User's words, then an empty line, then the link. */
export const shareText = (message: string, url: string): string => {
  const words = message.trim();

  return words === "" ? url : `${words}\n\n${url}`;
};

const encodedText = ({ message, url }: ShareContent): string =>
  encodeURIComponent(shareText(message, url));

/**
 * The URL that opens each app ready to send the Invite link. Telegram takes
 * the words and the link apart; Facebook takes only the link, and ignores
 * any text a page passes it.
 */
const shareUrls = {
  whatsapp: (content: ShareContent) =>
    `https://wa.me/?text=${encodedText(content)}`,
  facebook: ({ url }: ShareContent) =>
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  telegram: ({ message, url }: ShareContent) =>
    `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(message.trim())}`,
  sms: (content: ShareContent) => `sms:?&body=${encodedText(content)}`,
} satisfies Record<string, (content: ShareContent) => string>;

/** An app the Invite link can be sent through. */
export type ShareTarget = keyof typeof shareUrls;

/** In the order the drawer shows them. */
export const shareTargets: readonly ShareTarget[] = [
  "whatsapp",
  "facebook",
  "telegram",
  "sms",
];

export const shareUrl = (target: ShareTarget, content: ShareContent): string =>
  shareUrls[target](content);

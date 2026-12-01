import { describe, expect, it } from "vite-plus/test";

import { shareText, shareUrl } from "#/modules/friends/share-targets.ts";

const content = {
  message: "Join me & see my Wishes ",
  url: "https://wishlist.app/invite/abc",
};

describe(shareText, () => {
  it("puts the link on its own line after the words", () => {
    expect(shareText(content.message, content.url)).toBe(
      "Join me & see my Wishes\n\nhttps://wishlist.app/invite/abc"
    );
  });

  it("sends the link alone when the message is blank", () => {
    expect(shareText("  ", content.url)).toBe(content.url);
  });
});

describe(shareUrl, () => {
  it("gives WhatsApp the message and the link as one text", () => {
    const url = new URL(shareUrl("whatsapp", content));

    expect(url.searchParams.get("text")).toBe(
      "Join me & see my Wishes\n\nhttps://wishlist.app/invite/abc"
    );
  });

  it("gives Telegram the words and the link apart", () => {
    const url = new URL(shareUrl("telegram", content));

    expect(url.searchParams.get("url")).toBe(content.url);
    expect(url.searchParams.get("text")).toBe("Join me & see my Wishes");
  });

  it("gives Facebook only the link", () => {
    const url = new URL(shareUrl("facebook", content));

    expect([...url.searchParams.keys()]).toStrictEqual(["u"]);
    expect(url.searchParams.get("u")).toBe(content.url);
  });
});

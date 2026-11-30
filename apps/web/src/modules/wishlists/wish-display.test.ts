import { describe, expect, it } from "vite-plus/test";

import { linkDomain } from "#/modules/wishlists/wish-display.ts";

describe("a Wish on its card", () => {
  it.each([
    ["https://www.example.com/bike?color=blue", "example.com"],
    ["http://shop.example.fr/a", "shop.example.fr"],
  ])("shows the link %s by its domain, %s", (url, domain) => {
    expect(linkDomain(url)).toBe(domain);
  });
});

import { describe, expect, it } from "vite-plus/test";

import {
  formatWishPrice,
  linkDomain,
} from "#/modules/wishlists/wish-display.ts";

describe("a Wish on its card", () => {
  it.each([
    [2550, "EUR", "€25.50"],
    [1500, "JPY", "¥1,500"],
    [1125, "KWD", "KWD 1.125"],
    [0, "USD", "$0.00"],
  ])(
    "shows %i minor units of %s as %s, in English",
    (minor, currency, shown) => {
      expect(formatWishPrice(minor, currency).replaceAll(" ", " ")).toBe(shown);
    }
  );

  it.each([
    ["https://www.example.com/bike?color=blue", "example.com"],
    ["http://shop.example.fr/a", "shop.example.fr"],
  ])("shows the link %s by its domain, %s", (url, domain) => {
    expect(linkDomain(url)).toBe(domain);
  });
});

import { describe, expect, it } from "vite-plus/test";

import { m } from "@wishlist/i18n/messages";

import { headTitle, pageTitle } from "#/modules/app/page-title.ts";

describe(pageTitle, () => {
  it("is the app's name alone without a segment", () => {
    expect(pageTitle()).toBe(m.common_app_name());
  });

  it("names the page first, then the pages that lead to it, then the app", () => {
    expect(pageTitle("Alice's Wishlist", "Friends")).toBe(
      `Alice's Wishlist | Friends | ${m.common_app_name()}`
    );
  });

  it("drops a blank segment", () => {
    expect(pageTitle("Users", " ", "", undefined, "Admin")).toBe(
      `Users | Admin | ${m.common_app_name()}`
    );
  });
});

describe(headTitle, () => {
  it("is the title of the deepest match whose head gives one", () => {
    expect(
      headTitle([
        { meta: [{ title: "Root" }] },
        { meta: [{ title: "Friends" }, undefined] },
        { meta: [{}] },
        {},
      ])
    ).toBe("Friends");
  });

  it("is undefined when no head gives a title", () => {
    expect(headTitle([{}, { meta: [undefined] }])).toBeUndefined();
  });
});

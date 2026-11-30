import { describe, expect, it } from "vite-plus/test";

import { m } from "@wishlist/i18n/messages";

import { adminPageTitle } from "#/modules/admin/admin-page-title.ts";
import { pageTitle } from "#/modules/app/page-title.ts";

describe(adminPageTitle, () => {
  it("names the page under Admin", () => {
    expect(adminPageTitle({ forbidden: false }, "Users")).toBe(
      pageTitle("Users", m.app_admin())
    );
  });

  it("names the Forbidden page the area renders in its place", () => {
    expect(adminPageTitle({ forbidden: true }, "Users")).toBe(
      pageTitle(m.auth_forbidden_title())
    );
  });
});

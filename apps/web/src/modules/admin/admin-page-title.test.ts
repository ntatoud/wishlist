import { describe, expect, it } from "vite-plus/test";

import { adminPageTitle } from "#/modules/admin/admin-page-title.ts";

describe(adminPageTitle, () => {
  it("names the page under Admin", () => {
    expect(adminPageTitle({ forbidden: false }, "Users")).toBe(
      "Users | Admin | Zenvie"
    );
  });

  it("names the Forbidden page the area renders in its place", () => {
    expect(adminPageTitle({ forbidden: true }, "Users")).toBe(
      "You may not open this page | Zenvie"
    );
  });
});

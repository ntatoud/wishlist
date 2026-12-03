import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { PrivacyNotice } from "#/modules/auth/privacy-notice.tsx";

describe(PrivacyNotice, () => {
  it("says signing up accepts the Privacy policy, linked", async () => {
    const router = createRouter({
      history: createMemoryHistory({ initialEntries: ["/"] }),
      routeTree: createRootRoute({ component: PrivacyNotice }),
    });

    await render(<RouterProvider router={router} />);

    await expect
      .element(
        page.getByText("By creating an account, you accept the privacy policy")
      )
      .toBeVisible();
    await expect
      .element(page.getByRole("link", { name: "the privacy policy" }))
      .toHaveAttribute("href", "/privacy");
  });
});

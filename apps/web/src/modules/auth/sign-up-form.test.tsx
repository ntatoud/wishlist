import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { SignUpForm } from "#/modules/auth/sign-up-form.tsx";

const renderSignUpForm = async () => {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({
      component: () => <SignUpForm redirect="/" />,
    }),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

describe("the Sign-up form, its privacy notice", () => {
  it("says under the button that signing up accepts the Privacy policy, linked", async () => {
    await renderSignUpForm();

    await expect
      .element(
        page.getByText("By creating an account, you accept the privacy policy")
      )
      .toBeVisible();
    await expect
      .element(page.getByRole("link", { name: "the privacy policy" }))
      .toHaveAttribute("href", "/privacy");
  });

  it("asks for no consent: there is no checkbox", async () => {
    await renderSignUpForm();

    await expect
      .element(page.getByRole("button", { name: "Sign up" }))
      .toBeVisible();
    expect(page.getByRole("checkbox").elements()).toHaveLength(0);
  });
});

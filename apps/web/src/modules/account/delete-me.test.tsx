import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { Toaster } from "@wishlist/ui/toast";

import { DeleteMeSetting } from "#/modules/account/delete-me-setting.tsx";

vi.setConfig({ testTimeout: 15_000 });

interface Sent {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

/** Answers each request with the next of `answers`; returns what was sent. */
const serve = (
  ...answers: readonly { readonly status: number; readonly body?: unknown }[]
) => {
  const sent: Sent[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      const answer = answers[sent.length] ?? { status: 500 };

      sent.push({
        body: await request.json(),
        method: request.method,
        path: new URL(request.url).pathname,
      });

      return answer.body === undefined
        ? new Response(null, { status: answer.status })
        : Response.json(answer.body, { status: answer.status });
    })
  );

  return sent;
};

/** The setting at `/`, and the Sign-in page at `/sign-in`. */
const renderSetting = async () => {
  const root = createRootRoute({ component: Outlet });

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: root.addChildren([
      createRoute({
        component: () => <DeleteMeSetting handle="ada" />,
        getParentRoute: () => root,
        path: "/",
      }),
      createRoute({
        component: () => <p>Sign-in page</p>,
        getParentRoute: () => root,
        path: "/sign-in",
      }),
    ]),
  });

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );

  return router;
};

const dialog = () => page.getByRole("dialog");

const password = () => dialog().getByLabelText("Your password, to confirm");

const confirm = () =>
  dialog().getByRole("button", { name: "Delete my account" });

const open = async () => {
  await page.getByRole("button", { name: "Delete" }).click();
};

describe("deleting oneself, the dialog", () => {
  it("says what will be lost before asking for the password", async () => {
    serve();
    await renderSetting();

    await open();

    await expect
      .element(dialog().getByRole("heading"))
      .toHaveTextContent("Delete your account?");
    await expect
      .element(
        dialog().getByText(
          "Your Wishlists and their Wishes are deleted, with every Reservation on them."
        )
      )
      .toBeVisible();
    await expect
      .element(
        dialog().getByText(
          "Your Friendships end, and your Reservations on your Friends' Wishlists are cancelled."
        )
      )
      .toBeVisible();
    await expect
      .element(dialog().getByText("Your Handle @ada becomes free for anyone."))
      .toBeVisible();
    await expect.element(password()).toBeVisible();
  });

  it("says backups forget the data within 6 hours, with how they work", async () => {
    serve();
    await renderSetting();

    await open();

    await expect
      .element(
        dialog().getByText(
          /^Your data is erased right away\. Our backups keep it for 6 hours at most, then it is gone from them too\./u
        )
      )
      .toBeVisible();
    await expect
      .element(dialog().getByRole("link", { name: "Learn more about backups" }))
      .toHaveAttribute(
        "href",
        "https://neon.com/docs/postgres/backup-restore/history-window"
      );
  });

  it("sends nothing without a password", async () => {
    const sent = serve();
    await renderSetting();

    await open();
    await confirm().click();

    await expect
      .element(dialog().getByText("Enter your password."))
      .toBeVisible();
    expect(sent).toStrictEqual([]);
  });
});

describe("deleting oneself, the password", () => {
  it("shows a wrong password on its field, then deletes and lands signed out", async () => {
    const sent = serve(
      { body: { _tag: "WrongPassword" }, status: 403 },
      { status: 204 }
    );

    const router = await renderSetting();

    await open();
    await password().fill("not mine");
    await confirm().click();

    await expect
      .element(dialog().getByText("This is not your password."))
      .toBeVisible();
    expect(router.state.location.pathname).toBe("/");

    await password().fill("correct horse battery");
    await confirm().click();

    await expect.element(page.getByText("Sign-in page")).toBeVisible();
    await expect
      .element(page.getByText("Your account is deleted."))
      .toBeVisible();
    expect(sent).toStrictEqual([
      {
        body: { password: "not mine" },
        method: "POST",
        path: "/api/auth/me/delete",
      },
      {
        body: { password: "correct horse battery" },
        method: "POST",
        path: "/api/auth/me/delete",
      },
    ]);
  });

  it("stays open with a message when the deletion fails", async () => {
    serve({ status: 500 });
    const router = await renderSetting();

    await open();
    await password().fill("correct horse battery");
    await confirm().click();

    // The visible error, ahead of the form's screen-reader <output>, which says it a frame later.
    await expect
      .element(
        dialog().getByText("Could not delete your account. Try again.").first()
      )
      .toBeVisible();
    expect(router.state.location.pathname).toBe("/");
  });
});

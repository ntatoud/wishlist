import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
  useRouteContext,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { AccountPage } from "#/modules/account/account-page.tsx";
import { currentUserQueryOptions } from "#/modules/auth/current-user.ts";
import { PreferencesProvider } from "#/modules/preferences/preferences-provider.tsx";

const ada = {
  displayName: "Ada Lovelace",
  email: "ada@example.com",
  handle: "ada",
  id: "0196f0c4-0000-7000-8000-000000000001",
  role: null,
};

const decodeChange = Schema.decodeUnknownSync(
  Schema.Struct({ handle: Schema.String })
);

/** The Account page of the User the root route read, as `/account` renders it. */
const AccountRoute = () => {
  const { currentUser } = useRouteContext({ strict: false });

  return currentUser ? <AccountPage user={currentUser} /> : null;
};

/**
 * `/account` for Ada: the root route reads her from the query cache, as the
 * app's does, so a change to her shows once the routes run again.
 */
const renderAccountPage = async () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(currentUserQueryOptions.queryKey, ada);

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute({
      beforeLoad: async () => ({
        currentUser: await queryClient.query({
          ...currentUserQueryOptions,
          staleTime: "static",
        }),
      }),
      component: () => (
        <PreferencesProvider>
          <AccountRoute />
        </PreferencesProvider>
      ),
    }),
  });

  await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

/**
 * Answers the Handle endpoint as the server would, with `answer` for a
 * refusal, and keeps the bodies the page sent to it.
 */
const serveHandle = (answer?: { status: number; body: object }) => {
  const sent: unknown[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      const body = decodeChange(await request.json());

      sent.push(body);

      return answer === undefined
        ? Response.json({ ...ada, handle: body.handle })
        : Response.json(answer.body, { status: answer.status });
    })
  );

  return sent;
};

const openHandleForm = async () => {
  await page.getByRole("button", { name: "Edit your Handle" }).click();

  return page.getByRole("textbox", { name: "Handle" });
};

describe("the Account page, its Handle", () => {
  it("warns that the old Handle is freed, then saves the new one, lowercased, and shows it", async () => {
    const sent = serveHandle();
    await renderAccountPage();

    const field = await openHandleForm();
    await expect
      .element(
        page.getByText(
          "Your old @ada becomes free for anyone at once, and links to it stop working."
        )
      )
      .toBeVisible();
    await expect.element(field).toHaveValue("ada");
    await field.fill(" Ada_King ");
    await page.getByRole("button", { name: "Change Handle" }).click();

    await expect.element(page.getByText("@ada_king")).toBeVisible();
    await expect.element(field).not.toBeInTheDocument();
    expect(sent).toStrictEqual([{ handle: "ada_king" }]);
  });

  it("closes on Escape without sending anything", async () => {
    const sent = serveHandle();
    await renderAccountPage();

    const field = await openHandleForm();
    await field.fill("ada_king");
    await userEvent.keyboard("{Escape}");

    await expect.element(field).not.toBeInTheDocument();
    await expect.element(page.getByText("@ada")).toBeVisible();
    expect(sent).toStrictEqual([]);
  });

  it("refuses a Handle that breaks the rules without sending it", async () => {
    const sent = serveHandle();
    await renderAccountPage();

    const field = await openHandleForm();
    await field.fill("ada-king");
    await page.getByRole("button", { name: "Change Handle" }).click();

    await expect
      .element(
        page.getByText(
          "Start with a letter, then use only letters, digits and underscores."
        )
      )
      .toBeVisible();
    expect(sent).toStrictEqual([]);
  });

  it("says on the field when the Handle is already used", async () => {
    serveHandle({ body: { _tag: "HandleAlreadyUsed" }, status: 409 });
    await renderAccountPage();

    const field = await openHandleForm();
    await field.fill("grace");
    await page.getByRole("button", { name: "Change Handle" }).click();

    await expect
      .element(page.getByText("This handle is taken. Pick another one."))
      .toBeVisible();
    await expect.element(field).toBeVisible();
  });

  it("says so when the server fails to save it", async () => {
    serveHandle({ body: {}, status: 500 });
    await renderAccountPage();

    const field = await openHandleForm();
    await field.fill("ada_king");
    await page.getByRole("button", { name: "Change Handle" }).click();

    // The visible error, ahead of the form's screen-reader <output>, which says it a frame later.
    await expect
      .element(
        page.getByText("Could not change your Handle. Try again.").first()
      )
      .toBeVisible();
  });
});

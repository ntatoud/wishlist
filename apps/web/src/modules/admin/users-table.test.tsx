import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { UsersTable } from "#/modules/admin/users-table.tsx";

describe(UsersTable, () => {
  it("shows each User's mark beside their name", async () => {
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async () => {
        await Promise.resolve();

        return Response.json([
          {
            displayName: "Ada Lovelace",
            email: "ada@example.com",
            handle: "ada",
            id: "user-1",
          },
        ]);
      })
    );

    await render(
      <QueryClientProvider client={new QueryClient()}>
        <UsersTable />
      </QueryClientProvider>
    );

    const name = page.getByRole("cell", { name: "Ada Lovelace" });
    await expect
      .element(name.getByRole("presentation"))
      .toHaveAttribute("src", expect.stringMatching(/^data:image\/svg\+xml/u));
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Effect } from "effect";
import { describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { useAlertDialogController } from "@wishlist/ui/alert-dialog";
import { Button } from "@wishlist/ui/button";

import { ConfirmDialog } from "#/modules/app/confirm-dialog.tsx";

type Send = (id: string) => Promise<void>;

const Harness = ({ send }: { readonly send: Send }) => {
  const controller = useAlertDialogController();

  return (
    <>
      <Button
        onClick={async () => {
          await controller.open();
        }}
      >
        Open
      </Button>
      <ConfirmDialog
        confirm="Delete"
        controller={controller}
        description="It is gone for good."
        mutation={{
          mutationFn: send,
          onSuccess: () => {
            controller.close();
          },
        }}
        title="Delete Birthday?"
        variables="birthday"
      />
    </>
  );
};

const openWith = async (send: Send) => {
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness send={send} />
    </QueryClientProvider>
  );
  await page.getByRole("button", { name: "Open" }).click();
  await expect
    .element(page.getByRole("alertdialog", { name: "Delete Birthday?" }))
    .toBeVisible();
};

describe(ConfirmDialog, () => {
  it("asks with its description, then sends its request on the destructive button", async () => {
    const send = vi.fn<Send>(async () => {
      await Promise.resolve();
    });

    await openWith(send);

    await expect.element(page.getByText("It is gone for good.")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();

    await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
    expect(send).toHaveBeenCalledExactlyOnceWith("birthday", expect.anything());
  });

  it("closes on Cancel without sending anything", async () => {
    const send = vi.fn<Send>();
    await openWith(send);

    await page.getByRole("button", { name: "Cancel" }).click();

    await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("cannot send twice while its request is under way", async () => {
    // Never settles: the request stays under way.
    const send = vi.fn<Send>(async () => {
      await Effect.runPromise(Effect.never);
    });

    await openWith(send);

    const destructive = page.getByRole("button", { name: "Delete" });
    await destructive.click();

    await expect.element(destructive).toBeDisabled();
    expect(send).toHaveBeenCalledOnce();
  });

  it("still waits for its request when closed and opened again", async () => {
    // Never settles: the request stays under way.
    const send = vi.fn<Send>(async () => {
      await Effect.runPromise(Effect.never);
    });

    await openWith(send);
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect.element(page.getByRole("alertdialog")).not.toBeInTheDocument();
    await page.getByRole("button", { name: "Open" }).click();

    await expect
      .element(page.getByRole("button", { name: "Delete" }))
      .toBeDisabled();
    expect(send).toHaveBeenCalledOnce();
  });
});

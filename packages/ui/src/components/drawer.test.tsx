import { describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { Button } from "@wishlist/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@wishlist/ui/drawer";

vi.setConfig({ testTimeout: 15_000 });

const drawer = () => page.getByRole("dialog", { name: "Share" });

describe("the Drawer", () => {
  it("rises from its trigger as a card over the bottom edge, named and described, and closes from its Close part", async () => {
    expect.hasAssertions();

    await page.viewport(390, 800);
    await render(
      <Drawer>
        <DrawerTrigger render={<Button />}>Open</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Share</DrawerTitle>
            <DrawerDescription>Send the list to a friend.</DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose render={<Button />}>Done</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
    await page.getByRole("button", { name: "Open" }).click();

    await expect
      .element(drawer())
      .toHaveAccessibleDescription("Send the list to a friend.");
    await vi.waitFor(() => {
      const box = drawer().element().getBoundingClientRect();

      expect([Math.round(box.bottom), Math.round(box.width)]).toStrictEqual([
        792, 374,
      ]);
    });
    await expect
      .element(page.getByRole("heading", { name: "Share" }))
      .toHaveStyle({ textAlign: "center" });

    const backdrop = document
      .querySelector("[data-slot=drawer-backdrop]")
      ?.getBoundingClientRect();

    expect([backdrop?.width, backdrop?.height]).toStrictEqual([390, 800]);

    await page.getByRole("button", { name: "Done" }).click();

    await expect.element(drawer()).not.toBeInTheDocument();
  });
});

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

  it("fits a long body under the top of a short screen and scrolls it, so the drawer can bring a focused field into view", async () => {
    expect.hasAssertions();

    await page.viewport(390, 500);
    await render(
      <Drawer>
        <DrawerTrigger render={<Button />}>Open</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Share</DrawerTitle>
          </DrawerHeader>
          <div className="flex flex-col gap-6">
            {Array.from({ length: 12 }, (_, index) => (
              <input aria-label={`Field ${index + 1}`} key={index} />
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    );
    await page.getByRole("button", { name: "Open" }).click();

    await vi.waitFor(() => {
      const box = drawer().element().getBoundingClientRect();

      expect([Math.round(box.top), Math.round(box.bottom)]).toStrictEqual([
        88, 492,
      ]);
    });

    const body = drawer()
      .element()
      .querySelector<HTMLElement>("[data-slot=drawer-body]");

    expect(body?.scrollHeight).toBeGreaterThan(body?.clientHeight ?? 0);
    expect(body && getComputedStyle(body).overflowY).toBe("auto");

    // What the drawer sets on its viewport while a 200px keyboard is up: it then stands 12px above it.
    const viewport = document.querySelector<HTMLElement>(
      "[data-slot=drawer-viewport]"
    );

    viewport?.style.setProperty("--keyboard-inset", "200px");

    if (viewport) {
      viewport.dataset["keyboard"] = "";
    }

    await vi.waitFor(() => {
      const box = drawer().element().getBoundingClientRect();

      expect([Math.round(box.top), Math.round(box.bottom)]).toStrictEqual([
        12, 288,
      ]);
    });
  });
});

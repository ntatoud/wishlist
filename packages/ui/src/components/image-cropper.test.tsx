import { describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { ImageCropper } from "@wishlist/ui/image-cropper";
import type { ImageCropArea } from "@wishlist/ui/image-cropper";

vi.setConfig({ testTimeout: 15_000 });

type OnAreaChange = (area: ImageCropArea) => void;

// 400 by 200 pixels: a square frame shows 200 by 200 of it at most.
const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#888"/></svg>'
)}`;

describe("the ImageCropper", () => {
  it("reports the largest square in the middle once the image loads, in the image's pixels", async () => {
    expect.hasAssertions();

    const onAreaChange = vi.fn<OnAreaChange>();
    await render(
      <ImageCropper
        aria-label="Profile picture"
        src={photo}
        alt="Your photo"
        onAreaChange={onAreaChange}
      />
    );

    await expect
      .poll(() => onAreaChange.mock.lastCall?.[0])
      .toStrictEqual({ height: 200, width: 200, x: 100, y: 0 });
    await expect
      .element(page.getByRole("group", { name: "Profile picture" }))
      .toBeVisible();
  });
});

import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { AppVersion } from "#/modules/version/app-version.tsx";

const sha = "3a94b2e0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6";

describe(AppVersion, () => {
  afterEach(() => {
    globalThis.__APP_VERSION__ = undefined;
    globalThis.__APP_COMMIT__ = undefined;
  });

  it("shows the baked version, linking to its commit", async () => {
    globalThis.__APP_VERSION__ = "0.4.0-pr.212.3a94b2e";
    globalThis.__APP_COMMIT__ = sha;

    await render(<AppVersion />);

    await expect
      .element(page.getByRole("link", { name: "0.4.0-pr.212.3a94b2e" }))
      .toHaveAttribute(
        "href",
        `https://github.com/ntatoud/zenvie/commit/${sha}`
      );
  });

  it("links a release to its GitHub Release, not its commit", async () => {
    globalThis.__APP_VERSION__ = "0.4.0";
    globalThis.__APP_COMMIT__ = sha;

    await render(<AppVersion />);

    await expect
      .element(page.getByRole("link", { name: "0.4.0" }))
      .toHaveAttribute(
        "href",
        "https://github.com/ntatoud/zenvie/releases/tag/v0.4.0"
      );
  });

  it("shows the version without a link when the build knew no commit", async () => {
    globalThis.__APP_VERSION__ = "0.0.0-local.";
    globalThis.__APP_COMMIT__ = "";

    await render(<AppVersion />);

    await expect.element(page.getByText("0.0.0-local.")).toBeInTheDocument();
    expect(page.getByRole("link").elements()).toHaveLength(0);
  });

  it("shows nothing in a bundle built without a version", async () => {
    const { container } = await render(<AppVersion />);

    expect(container.textContent).toBe("");
  });
});

import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { UserMark } from "#/modules/app/user-mark.tsx";

describe(UserMark, () => {
  it("shows the first letter of the display name", async () => {
    await render(
      <UserMark
        data-testid="mark"
        displayName="Ada Lovelace"
        pictureHash={null}
        userId="user-1"
      />
    );

    await expect.element(page.getByTestId("mark")).toHaveTextContent("A");
  });

  it("shows the same letter when a picture hash is given", async () => {
    await render(
      <UserMark
        data-testid="mark"
        displayName="Grace"
        pictureHash="abc123"
        userId="user-2"
      />
    );

    await expect.element(page.getByTestId("mark")).toHaveTextContent("G");
  });
});

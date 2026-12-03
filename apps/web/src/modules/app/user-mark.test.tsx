import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { UserMark } from "#/modules/app/user-mark.tsx";

/** Renders one mark per id, side by side, and reads the picture each shows. */
const picturesOf = async (
  ...userIds: readonly string[]
): Promise<readonly string[]> => {
  const marks = userIds.map((userId, index) => ({
    testId: `mark-${index}`,
    userId,
  }));

  await render(
    <>
      {marks.map(({ testId, userId }) => (
        <UserMark
          data-testid={testId}
          key={testId}
          pictureHash={null}
          userId={userId}
        />
      ))}
    </>
  );

  return await Promise.all(
    marks.map(async ({ testId }) => {
      const picture = page.getByTestId(testId).getByRole("presentation");

      await expect.element(picture).toBeInTheDocument();

      return picture.element().getAttribute("src") ?? "";
    })
  );
};

const svgOf = (src: string): string =>
  decodeURIComponent(src.slice(src.indexOf(",") + 1));

describe(UserMark, () => {
  it("shows a decorative generated picture", async () => {
    await render(
      <UserMark data-testid="mark" pictureHash={null} userId="user-1" />
    );

    const picture = page.getByTestId("mark").getByRole("presentation");
    await expect.element(picture).toHaveAttribute("alt", "");
    await expect
      .element(picture)
      .toHaveAttribute("src", expect.stringMatching(/^data:image\/svg\+xml/u));
  });

  it("gives the same User the same picture on every render", async () => {
    const [first, second] = await picturesOf("user-1", "user-1");

    expect(first).toBe(second);
  });

  it("gives two Users different pictures", async () => {
    const [ada, grace] = await picturesOf("user-1", "user-2");

    expect(ada).not.toBe(grace);
  });

  it("renders the same picture on the server as in the browser", async () => {
    const markup = renderToString(
      <UserMark pictureHash={null} userId="user-1" />
    );

    const [src = ""] = await picturesOf("user-1");

    expect(markup).toContain(src.replaceAll("&", "&amp;"));
  });

  it("draws a still picture that fetches nothing", async () => {
    const [src = ""] = await picturesOf("user-1");
    const svg = svgOf(src);

    expect(svg).toMatch(/^<svg/u);
    expect(svg).not.toMatch(/<animate|@keyframes|animation/u);
    // Its licence names URLs as text; every reference points inside the SVG.
    expect(svg).toMatch(/href="#/u);
    expect(svg).not.toMatch(/(?:href|src)="(?!#)|url\((?!#)|@import/u);
  });
});

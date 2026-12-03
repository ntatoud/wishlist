import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import {
  ada,
  renderAccountPage,
} from "#/modules/account/testing/render-account-page.tsx";

const NEW_HASH = "5f2b9c0e1d3a4b6c7d8e9f0a1b2c3d4e";

/** Ada, with a Profile picture. */
const pictured = { ...ada, pictureHash: "0a1b2c3d4e5f60718293a4b5c6d7e8f9" };

/** What the page sent to the picture endpoint. */
interface Sent {
  readonly method: string;
  readonly contentType: string | null;
  readonly body: Blob;
}

/**
 * Answers the picture endpoint with `status`, the new hash on a success, and
 * keeps what the page sent to it.
 */
const servePicture = (status = 200) => {
  const sent: Sent[] = [];
  const passThrough = globalThis.fetch;

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);

      // The WebP encoder's WebAssembly, fetched where the canvas encodes none.
      if (!request.url.endsWith("/api/me/picture")) {
        return await passThrough(input, init);
      }

      sent.push({
        body: await request.blob(),
        contentType: request.headers.get("content-type"),
        method: request.method,
      });

      if (status !== 200) {
        return new Response(null, { status });
      }

      return request.method === "DELETE"
        ? new Response(null, { status: 204 })
        : Response.json({ pictureHash: NEW_HASH });
    })
  );

  return sent;
};

/** A `type` image of `width` by `height`, a photo standing in for the User's. */
const photo = async (width: number, height: number, type = "image/png") => {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");

  if (context === null) {
    throw new Error("No 2D context");
  }

  context.fillStyle = "#7c3aed";
  context.fillRect(0, 0, width, height);

  const blob = await canvas.convertToBlob({ type });

  return new File([blob], "photo", { type });
};

/** A file of `bytes` bytes that says it is a PNG. */
const heavy = (bytes: number) =>
  new File([new Uint8Array(bytes)], "heavy.png", { type: "image/png" });

const fileInput = () => page.getByLabelText("Image for your Profile picture");

const pick = async (file: File) => {
  await fileInput().upload(file);
};

const dialog = () => page.getByRole("dialog");

const removeButton = () =>
  page.getByRole("button", { name: "Remove your Profile picture" });

const save = () => dialog().getByRole("button", { name: "Save" });

/** Picks `file`, and waits for the crop dialog to know its crop. */
const pickAndCrop = async (file: File) => {
  await pick(file);
  await expect
    .element(dialog().getByLabelText("Crop area"))
    .toHaveAttribute("aria-valuetext");
};

const markOf = () =>
  page.getByRole("region", { name: "Profile" }).getByTestId("profile-picture");

const pictureOf = (mark: ReturnType<typeof markOf>) =>
  mark.element().querySelector('img[src^="/api/"]');

describe("the Account page, its Profile picture", () => {
  it("shows the generated picture when the User has none", async () => {
    servePicture();
    await renderAccountPage();

    await expect.element(markOf().getByRole("presentation")).toBeVisible();
    expect(pictureOf(markOf())).toBeNull();
  });

  it("crops the picked photo, sends it as a 256×256 WebP, and shows the new picture", async () => {
    const sent = servePicture();
    await renderAccountPage();

    await pickAndCrop(await photo(800, 600));
    await save().click();

    await expect.element(dialog()).not.toBeInTheDocument();
    await expect
      .poll(() => pictureOf(markOf())?.getAttribute("src"))
      .toBe(
        `/api/users/0196f0c4-0000-7000-8000-000000000001/picture/${NEW_HASH}`
      );

    const [upload] = sent;
    const bitmap = await createImageBitmap(upload?.body ?? new Blob());
    expect({
      contentType: upload?.contentType,
      height: bitmap.height,
      method: upload?.method,
      sent: sent.length,
      type: upload?.body.type,
      width: bitmap.width,
    }).toStrictEqual({
      contentType: "image/webp",
      height: 256,
      method: "PUT",
      sent: 1,
      type: "image/webp",
      width: 256,
    });
  });

  it("still sends a 256×256 WebP where the canvas encodes PNG only, as Safari's", async () => {
    const sent = servePicture();
    const picked = await photo(640, 480);
    // Safari's canvas answers a PNG when asked for a WebP.
    vi.spyOn(OffscreenCanvas.prototype, "convertToBlob").mockResolvedValue(
      new Blob([new Uint8Array(1)], { type: "image/png" })
    );
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    await renderAccountPage();

    await pickAndCrop(picked);
    await save().click();

    await expect.element(dialog()).not.toBeInTheDocument();

    const [upload] = sent;

    const bytes = new Uint8Array(
      await (upload?.body ?? new Blob()).arrayBuffer()
    );

    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: "image/webp" })
    );

    expect({
      height: bitmap.height,
      magic: new TextDecoder().decode(bytes.subarray(8, 12)),
      width: bitmap.width,
    }).toStrictEqual({ height: 256, magic: "WEBP", width: 256 });
  });

  it("sends nothing on Cancel", async () => {
    const sent = servePicture();
    await renderAccountPage();

    await pickAndCrop(await photo(400, 400, "image/jpeg"));
    await dialog().getByRole("button", { name: "Cancel" }).click();

    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([]);
  });

  it("refuses a file over 5 MB before any dialog opens", async () => {
    const sent = servePicture();
    await renderAccountPage();

    await pick(heavy(5 * 1024 * 1024 + 1));

    await expect
      .element(page.getByText("This image is over 5 MB. Pick a smaller one."))
      .toBeVisible();
    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([]);
  });

  it("refuses a file that is not a JPEG, a PNG or a WebP", async () => {
    servePicture();
    await renderAccountPage();

    await pick(await photo(100, 100, "image/gif"));

    await expect
      .element(page.getByText("Pick a JPEG, PNG or WebP image."))
      .toBeVisible();
    await expect.element(dialog()).not.toBeInTheDocument();
  });

  it("shows a failed upload above the footer, keeping the dialog open", async () => {
    servePicture(500);
    await renderAccountPage();

    await pickAndCrop(await photo(300, 300));
    await save().click();

    // The visible error, ahead of the form's screen-reader <output>.
    await expect
      .element(
        dialog()
          .getByText("Could not save your Profile picture. Try again.")
          .first()
      )
      .toBeVisible();
    expect(pictureOf(markOf())).toBeNull();
  });

  it("offers no Remove when the User has no picture", async () => {
    servePicture();
    await renderAccountPage();

    await expect.element(markOf()).toBeVisible();
    await expect.element(removeButton()).not.toBeInTheDocument();
  });

  it("removes the picture at once, with no confirmation, and shows the generated one", async () => {
    const sent = servePicture();
    await renderAccountPage(pictured);

    await removeButton().click();

    await expect.element(removeButton()).not.toBeInTheDocument();
    expect(pictureOf(markOf())).toBeNull();
    await expect.element(markOf().getByRole("presentation")).toBeVisible();
    expect(sent.map(({ method }) => method)).toStrictEqual(["DELETE"]);
    await expect.element(dialog()).not.toBeInTheDocument();
  });

  it("shows a failed removal as a message, keeping the picture", async () => {
    servePicture(500);
    await renderAccountPage(pictured);

    await removeButton().click();

    await expect
      .element(
        page.getByText("Could not remove your Profile picture. Try again.")
      )
      .toBeVisible();
    await expect.element(removeButton()).toBeVisible();
    expect(pictureOf(markOf())).not.toBeNull();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { DataExportSetting } from "#/modules/account/data-export-setting.tsx";

vi.setConfig({ testTimeout: 15_000 });

interface Sent {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

/** Answers each request with the next of `answers`; returns what was sent. */
const serve = (
  ...answers: readonly { readonly status: number; readonly body?: unknown }[]
) => {
  const sent: Sent[] = [];

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      const answer = answers[sent.length] ?? { status: 500 };

      sent.push({
        body: await request.json(),
        method: request.method,
        path: new URL(request.url).pathname,
      });

      return answer.body === undefined
        ? new Response(null, { status: answer.status })
        : Response.json(answer.body, { status: answer.status });
    })
  );

  return sent;
};

interface Download {
  readonly fileName: string;
  readonly file: Blob;
}

/** The files the page hands the browser to save, which it does not save. */
const catchDownloads = () => {
  const downloads: Download[] = [];
  const files = new Map<string, Blob>();
  const createObjectURL = URL.createObjectURL.bind(URL);

  vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
    const url = createObjectURL(file);

    if (file instanceof Blob) {
      files.set(url, file);
    }

    return url;
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
    function click(this: HTMLAnchorElement) {
      const file = files.get(this.href);

      if (file !== undefined) {
        downloads.push({ file, fileName: this.download });
      }
    }
  );
  onTestFinished(() => {
    vi.restoreAllMocks();
  });

  return downloads;
};

const ADA_EXPORT = {
  circles: [],
  exportedAt: "2026-12-03T09:30:00.000Z",
  format: "zenvie-data-export",
  friends: [],
  inviteLink: null,
  profilePicture: null,
  reservations: [],
  secretWishes: [],
  sessions: [
    {
      expiresAt: "2026-12-10T09:00:00.000Z",
      id: "session-1",
      lastsUntil: "2027-01-02T09:00:00.000Z",
      signedInAt: "2026-12-03T09:00:00.000Z",
    },
  ],
  user: {
    displayName: "Ada",
    email: "ada@example.com",
    handle: "ada",
    id: "user-1",
    role: null,
    signedUpAt: "2026-11-01T08:00:00.000Z",
  },
  version: 1,
  wishlists: [],
};

const renderSetting = async () => {
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <DataExportSetting />
    </QueryClientProvider>
  );
};

const dialog = () => page.getByRole("dialog");

const password = () => dialog().getByLabelText("Your password, to confirm");

const confirm = () =>
  dialog().getByRole("button", { name: "Download my data" });

const open = async () => {
  await page.getByRole("button", { name: "Download" }).click();
};

describe("downloading one's data", () => {
  it("asks for the password, says what the file holds, and sends nothing without one", async () => {
    const sent = serve();
    await renderSetting();

    await open();

    await expect
      .element(dialog().getByRole("heading"))
      .toHaveTextContent("Download your data?");
    await expect
      .element(
        dialog().getByText(
          "A JSON file of your details, sign-ins, Wishlists, Circles, Friends, Reservations, Secret Wishes and Profile picture, which you or another app can read. It never holds your password."
        )
      )
      .toBeVisible();

    await confirm().click();

    await expect
      .element(dialog().getByText("Enter your password."))
      .toBeVisible();
    expect(sent).toStrictEqual([]);
  });

  it("shows a wrong password on its field, then downloads the file and closes", async () => {
    const downloads = catchDownloads();

    const sent = serve(
      { body: { _tag: "WrongPassword" }, status: 403 },
      { body: ADA_EXPORT, status: 200 }
    );

    await renderSetting();

    await open();
    await password().fill("not mine");
    await confirm().click();

    await expect
      .element(dialog().getByText("This is not your password."))
      .toBeVisible();
    expect(downloads).toStrictEqual([]);

    await password().fill("correct horse battery");
    await confirm().click();

    await expect.element(dialog()).not.toBeInTheDocument();
    expect(sent).toStrictEqual([
      {
        body: { password: "not mine" },
        method: "POST",
        path: "/api/me/export",
      },
      {
        body: { password: "correct horse battery" },
        method: "POST",
        path: "/api/me/export",
      },
    ]);
    expect(downloads.map(({ fileName }) => fileName)).toStrictEqual([
      "zenvie-export-ada-2026-12-03.json",
    ]);

    const [download] = downloads;

    expect(download?.file.type).toBe("application/json");
    expect(JSON.parse((await download?.file.text()) ?? "")).toStrictEqual(
      ADA_EXPORT
    );
  });

  it("stays open with a message when the export fails", async () => {
    const downloads = catchDownloads();
    serve({ status: 500 });
    await renderSetting();

    await open();
    await password().fill("correct horse battery");
    await confirm().click();

    await expect
      .element(
        dialog().getByText("Could not export your data. Try again.").first()
      )
      .toBeVisible();
    expect(downloads).toStrictEqual([]);
  });
});

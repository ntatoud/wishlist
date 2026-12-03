import { onTestFinished, vi } from "vite-plus/test";

interface Sent {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

interface Answer {
  readonly status: number;
  readonly body?: unknown;
  /** Held back until it settles, for a request still pending. */
  readonly after?: Promise<void>;
}

/** Answers each request with the next of `answers`, in the order sent; returns what was sent. */
export const serve = (...answers: readonly Answer[]) => {
  const sent: Sent[] = [];
  let answered = 0;

  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (input, init) => {
      const request = new Request(input, init);
      // Taken before any await: a request sent while another waits gets the next answer.
      const answer = answers[answered] ?? { status: 500 };

      answered += 1;

      sent.push({
        body: await request.json(),
        method: request.method,
        path: new URL(request.url).pathname,
      });
      await answer.after;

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
export const catchDownloads = () => {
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

/** Ada's Data export, as the server sends it. */
export const ADA_EXPORT = {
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

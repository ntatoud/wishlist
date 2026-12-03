import { Clock, Duration, Effect, Layer, Logger, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, beforeEach, describe, expect, it } from "vite-plus/test";

import { AppLayer } from "#/app.ts";
import type { ApiBody, TestUser as User } from "#/modules/testing/index.ts";
import {
  apiRequest as request,
  lazyWebHandler,
  signUpUser,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

// The server's clock runs `shift` ahead of the real one, so a test can let
// the 24 hours of the limit pass.
let shift = Duration.zero;

const ShiftedClock = Layer.effect(
  Clock.Clock,
  Effect.gen(function* ShiftedClock() {
    const real = yield* Clock.Clock;

    const millis = () =>
      real.currentTimeMillisUnsafe() + Duration.toMillis(shift);

    return {
      ...real,
      currentTimeMillis: Effect.sync(millis),
      currentTimeMillisUnsafe: millis,
      currentTimeNanos: Effect.sync(() => BigInt(millis()) * 1_000_000n),
      currentTimeNanosUnsafe: () => BigInt(millis()) * 1_000_000n,
    };
  })
);

// What the server logs, each entry its messages.
const logged: unknown[][] = [];

const CapturedLogs = Logger.layer([
  Logger.make(({ message }) => {
    logged.push(Array.isArray(message) ? message : [message]);
  }),
]);

const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(
      Layer.provide([TestDatabase, TestEnv, ShiftedClock, CapturedLogs])
    ),
    { disableLogger: true }
  )
);

afterAll(dispose);

beforeEach(() => {
  shift = Duration.zero;
  logged.length = 0;
});

let users = 0;

const signUp = async (): Promise<User> => {
  users += 1;

  return await signUpUser(handler, `feedback_user_${users}`);
};

const CONTEXT = {
  browser: "Firefox 133",
  device: "phone",
  display: "pwa",
  locale: "fr",
  os: "Android 15",
  route: "/wishlists/$id",
  version: "1.4.0",
} as const;

const feedback = (overrides: ApiBody = {}): ApiBody => ({
  context: CONTEXT,
  kind: "bug",
  text: "The Wish list does not scroll on my phone.",
  ...overrides,
});

const send = async (user: User | undefined, body: ApiBody = feedback()) =>
  await handler(request("POST", "/feedback", user?.cookie, body));

const decodeLimitReached = Schema.decodeUnknownSync(
  Schema.Struct({
    _tag: Schema.Literal("FeedbackLimitReached"),
    retryAt: Schema.String,
  })
);

const sendMany = async (user: User, count: number) => {
  for (let sent = 0; sent < count; sent += 1) {
    // One after the other: the limit counts each send.
    // oxlint-disable-next-line no-await-in-loop
    expect((await send(user)).status).toBe(204);
  }
};

describe("sending Feedback", () => {
  it("accepts a Feedback from a signed-in User", async () => {
    const user = await signUp();

    expect((await send(user)).status).toBe(204);
  });

  it("answers 401 without a Session", async () => {
    expect((await send(undefined)).status).toBe(401);
  });

  it("refuses a text under 10 or over 2,000 characters", async () => {
    const user = await signUp();

    const statuses = await Promise.all(
      ["Too short", "a".repeat(2001), `  ${"a".repeat(9)}  `].map(
        async (text) => (await send(user, feedback({ text }))).status
      )
    );

    expect(statuses).toStrictEqual([400, 400, 400]);
    expect(
      (await send(user, feedback({ text: "a".repeat(2000) }))).status
    ).toBe(204);
  });

  it("refuses a kind other than Bug, Idea or Other", async () => {
    const user = await signUp();

    expect((await send(user, feedback({ kind: "praise" }))).status).toBe(400);
  });
});

describe("the limit of 30 per User per 24 hours", () => {
  it("refuses the 31st with when the User can send again", async () => {
    const user = await signUp();
    const before = Date.now();

    await sendMany(user, 30);

    const refused = await send(user);

    expect(refused.status).toBe(429);

    const { retryAt } = decodeLimitReached(await refused.json());
    const retry = Date.parse(retryAt);
    const day = Duration.toMillis(Duration.hours(24));

    // 24 hours after the first of the 30.
    expect(retry).toBeGreaterThanOrEqual(before + day);
    expect(retry).toBeLessThanOrEqual(Date.now() + day);
  });

  it("counts each User apart", async () => {
    const full = await signUp();
    const other = await signUp();

    await sendMany(full, 30);

    expect((await send(full)).status).toBe(429);
    expect((await send(other)).status).toBe(204);
  });

  it("lets the User send again 24 hours after their first", async () => {
    const user = await signUp();

    await sendMany(user, 30);

    shift = Duration.sum(Duration.hours(24), Duration.seconds(1));

    expect((await send(user)).status).toBe(204);
  });

  it("does not count a refused send", async () => {
    const user = await signUp();

    await sendMany(user, 30);

    expect((await send(user)).status).toBe(429);

    shift = Duration.sum(Duration.hours(24), Duration.seconds(1));

    await sendMany(user, 30);

    expect((await send(user)).status).toBe(429);
  });
});

describe("the issue a Feedback would file", () => {
  const loggedIssue = () => {
    const entry = logged.find(([message]) => message === "Feedback not filed");
    const issue = entry?.[1];

    if (issue === undefined) {
      throw new Error("No Feedback issue was logged");
    }

    return issue as {
      readonly body: string;
      readonly labels: readonly string[];
      readonly title: string;
    };
  };

  it("is logged, titled by the text's start, with nothing that identifies the User", async () => {
    const user = await signUp();

    const text =
      "When I open a Wishlist shared by @alice the page stays blank until I reload it twice.";

    expect((await send(user, feedback({ text }))).status).toBe(204);

    const issue = loggedIssue();

    expect(issue.title).toBe(
      "When I open a Wishlist shared by @alice the page stays…"
    );
    expect(issue.title.length).toBeLessThanOrEqual(60);
    expect(issue.body).not.toContain("@alice");
    expect(issue.body).toContain("@​alice");
    expect(issue.body).toContain("1.4.0");
    expect(issue.body).toContain("`/wishlists/$id`");
    expect(issue.body).toContain("Firefox 133");
    expect(issue.body).toContain("Android 15");
    expect(issue.body).toContain("Installed app");
    expect(JSON.stringify(logged)).not.toContain(user.id);
    expect(JSON.stringify(logged)).not.toContain(user.handle);
    expect(JSON.stringify(logged)).not.toContain(user.email);
  });

  it("is labelled by its kind, never with a factory label", async () => {
    const user = await signUp();

    const labelsOf = async (kind: string) => {
      logged.length = 0;
      expect((await send(user, feedback({ kind }))).status).toBe(204);

      return loggedIssue().labels;
    };

    await expect(labelsOf("bug")).resolves.toStrictEqual([
      "feedback",
      "triage",
      "type:bug",
    ]);
    await expect(labelsOf("idea")).resolves.toStrictEqual([
      "feedback",
      "triage",
      "type:feature",
    ]);
    await expect(labelsOf("other")).resolves.toStrictEqual([
      "feedback",
      "triage",
    ]);
  });
});

import { Layer } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { FEEDBACK_LIMIT } from "@wishlist/contracts/feedback/feedback";

import { AppLayer } from "#/app.ts";
import {
  apiRequest as request,
  hasRacePostgres,
  lazyWebHandler,
  makeRaceDatabase,
  signUpUser,
  TestEnv,
} from "#/modules/testing/index.ts";

// Two sends on a real Postgres, both started while a third connection holds
// the User's row. Skipped without RACE_DATABASE_URL.
describe.skipIf(!hasRacePostgres)("racing two Feedback sends", () => {
  const database = makeRaceDatabase();

  const { handler, dispose } = lazyWebHandler(() =>
    HttpRouter.toWebHandler(
      AppLayer.pipe(Layer.provide([database.layer, TestEnv])),
      { disableLogger: true }
    )
  );

  afterAll(async () => {
    await dispose();
    await database.drop();
  });

  const send = async (cookie: string) =>
    await handler(
      request("POST", "/feedback", cookie, {
        context: {
          browser: "Safari 18",
          device: "desktop",
          display: "tab",
          locale: "en",
          os: "macOS 15",
          route: "/",
          version: "1.0.0",
        },
        kind: "other",
        text: "Two sends at the very same time.",
      })
    );

  it("lets only one past the limit's last place", async () => {
    const user = await signUpUser(handler, "race_feedback");

    for (let sent = 1; sent < FEEDBACK_LIMIT; sent += 1) {
      // oxlint-disable-next-line no-await-in-loop
      expect((await send(user.cookie)).status).toBe(204);
    }

    const release = await database.holdRow("users", user.id);

    const first = send(user.cookie);
    const second = send(user.cookie);

    await database.untilWaiting(2);
    await release();

    const statuses = (await Promise.all([first, second]))
      .map(({ status }) => status)
      .toSorted();

    expect(statuses).toStrictEqual([204, 429]);
  });
});

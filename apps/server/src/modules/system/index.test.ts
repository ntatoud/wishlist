import { Layer } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { AppLayer } from "#/app.ts";
import {
  lazyWebHandler,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

describe("/api", () => {
  const { handler, dispose } = lazyWebHandler(() =>
    HttpRouter.toWebHandler(
      AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
      {
        disableLogger: true,
      }
    )
  );

  afterAll(dispose);

  it("GET /api/health returns ok", async () => {
    const response = await handler(new Request("http://localhost/api/health"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: "ok" });
  });

  it("returns 404 for an unknown route", async () => {
    const response = await handler(new Request("http://localhost/api/nope"));

    expect(response.status).toBe(404);
  });
});

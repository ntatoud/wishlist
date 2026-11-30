import { Effect, Layer } from "effect";
import { HttpServer } from "effect/http";
import { HttpApiTest } from "effect/http-api";
import { describe, expect, it } from "vite-plus/test";

import { Api } from "../../api/index.ts";
import { SystemHandlers } from "../handlers.ts";

// In-memory typed client wired straight to the handlers: same encoding,
// routing and decoding as the real server, without HTTP.
const makeClient = HttpApiTest.groups(Api, ["system"]);

const TestLayer = Layer.mergeAll(SystemHandlers, HttpServer.layerServices);

describe("system", () => {
  it("reports health", async () => {
    const health = await Effect.gen(function* reportHealth() {
      const client = yield* makeClient;

      return yield* client.health();
    }).pipe(Effect.scoped, Effect.provide(TestLayer), Effect.runPromise);

    expect(health.status).toBe("ok");
    expect(health.uptimeMs).toBeGreaterThanOrEqual(0);
  });
});

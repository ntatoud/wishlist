import { Placeholder } from "@wishlist/contracts/placeholders/placeholder";
import { Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { AppLayer } from "#/app.ts";
import { TestDatabase, TestEnv } from "#/modules/testing/index.ts";

const decodePlaceholder = Schema.decodeUnknownSync(
  Schema.toCodecJson(Placeholder)
);

const decodePlaceholders = Schema.decodeUnknownSync(
  Schema.toCodecJson(Schema.Array(Placeholder))
);

const post = (body: { readonly label: string }): Request =>
  new Request("http://localhost/api/placeholders", {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
    method: "POST",
  });

describe("/api/placeholders", () => {
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  );

  afterAll(dispose);

  it("creates a placeholder, then lists it", async () => {
    const created = await handler(post({ label: "first" }));

    expect(created.status).toBe(201);
    const placeholder = decodePlaceholder(await created.json());
    expect(placeholder.label).toBe("first");

    const listed = await handler(
      new Request("http://localhost/api/placeholders")
    );

    expect(listed.status).toBe(200);
    const ids = decodePlaceholders(await listed.json()).map(({ id }) => id);
    expect(ids).toContain(placeholder.id);
  });

  it("refuses an empty label", async () => {
    const response = await handler(post({ label: "" }));

    expect(response.status).toBe(400);
  });
});

import { Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, describe, expect, it } from "vite-plus/test";

import { Wishlist } from "@wishlist/contracts/wishlists/wishlist";

import { AppLayer } from "#/app.ts";
import {
  cookiesOf,
  lazyWebHandler,
  signUpRequest,
  TEST_APP_URL,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";

const decodeWishlist = Schema.decodeUnknownSync(Schema.toCodecJson(Wishlist));

const decodeTagged = Schema.decodeUnknownSync(
  Schema.Struct({ _tag: Schema.String })
);

const decodeMine = Schema.decodeUnknownSync(
  Schema.toCodecJson(Schema.NullOr(Wishlist))
);

type Body = Readonly<Record<string, string>>;

const request = (
  method: string,
  path: string,
  cookie: string | undefined,
  body?: Body
): Request => {
  const headers = new Headers({ "content-type": "application/json" });

  if (cookie !== undefined) {
    headers.set("cookie", cookie);
  }

  const init: RequestInit = { headers, method };

  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }

  return new Request(`${TEST_APP_URL}/api${path}`, init);
};

const mine = (cookie?: string) => request("GET", "/wishlists/mine", cookie);

const create = (
  cookie: string | undefined,
  body: { readonly name: string; readonly currency: string }
) => request("POST", "/wishlists", cookie, body);

const rename = (cookie: string | undefined, id: string, name: string) =>
  request("PUT", `/wishlists/${id}/name`, cookie, { name });

const changeCurrency = (
  cookie: string | undefined,
  id: string,
  currency: string
) => request("PUT", `/wishlists/${id}/currency`, cookie, { currency });

const remove = (cookie: string | undefined, id: string) =>
  request("DELETE", `/wishlists/${id}`, cookie);

const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  )
);

// Each test signs up a User of its own: a Wishlist is one per User.
let users = 0;

const signUp = async (): Promise<string> => {
  users += 1;

  const response = await handler(
    signUpRequest({
      displayName: `User ${users}`,
      email: `user${users}@example.com`,
      password: "correct horse battery",
    })
  );

  return cookiesOf(response);
};

const myWishlist = async (session: string) => {
  const response = await handler(mine(session));

  return decodeMine(await response.json());
};

const statusOf = async (pending: Request): Promise<number> => {
  const response = await handler(pending);

  return response.status;
};

const createOne = async (session: string) => {
  const response = await handler(
    create(session, { currency: "EUR", name: "Birthday" })
  );

  expect(response.status).toBe(201);

  return decodeWishlist(await response.json());
};

describe("/api/wishlists", () => {
  it("answers none when the User has no Wishlist, not an error", async () => {
    const session = await signUp();

    const response = await handler(mine(session));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toBeNull();
  });

  it("creates a Wishlist with its name trimmed, then answers it as mine", async () => {
    const session = await signUp();

    const response = await handler(
      create(session, { currency: "JPY", name: "  Birthday  " })
    );

    expect(response.status).toBe(201);
    const created = decodeWishlist(await response.json());
    expect(created.name).toBe("Birthday");
    expect(created.currency).toBe("JPY");

    const found = await myWishlist(session);
    expect(found?.id).toBe(created.id);
    expect(found?.name).toBe("Birthday");
  });

  it("refuses a second live Wishlist with WishlistLimitReached", async () => {
    const session = await signUp();
    await createOne(session);

    const response = await handler(
      create(session, { currency: "EUR", name: "Another" })
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toStrictEqual({
      _tag: "WishlistLimitReached",
    });
  });

  it("deletes a Wishlist, which the Owner never sees again, and creates a new one", async () => {
    const session = await signUp();
    const first = await createOne(session);

    const deleted = await handler(remove(session, first.id));

    expect(deleted.status).toBe(204);
    await expect(myWishlist(session)).resolves.toBeNull();
    await expect(statusOf(rename(session, first.id, "Back"))).resolves.toBe(
      404
    );

    const second = await createOne(session);
    const found = await myWishlist(session);

    expect(found?.id).toBe(second.id);
  });
});

describe("/api/wishlists, changing one", () => {
  it("renames a Wishlist", async () => {
    const session = await signUp();
    const wishlist = await createOne(session);

    const response = await handler(rename(session, wishlist.id, " Christmas "));

    expect(response.status).toBe(200);
    const renamed = decodeWishlist(await response.json());
    expect(renamed.name).toBe("Christmas");
    const found = await myWishlist(session);
    expect(found?.name).toBe("Christmas");
  });

  it("changes the currency of a Wishlist", async () => {
    const session = await signUp();
    const wishlist = await createOne(session);

    const response = await handler(changeCurrency(session, wishlist.id, "USD"));

    expect(response.status).toBe(200);
    const changed = decodeWishlist(await response.json());
    expect(changed.currency).toBe("USD");
    const found = await myWishlist(session);
    expect(found?.currency).toBe("USD");
  });
});

describe("/api/wishlists, refusing", () => {
  it.each([
    ["an empty name", { currency: "EUR", name: "   " }],
    ["a name over 100 characters", { currency: "EUR", name: "a".repeat(101) }],
    ["an unknown currency", { currency: "ABC", name: "Birthday" }],
    ["a NUL character in the name", { currency: "EUR", name: "a\u0000b" }],
  ])("refuses %s", async (_case, body) => {
    const session = await signUp();

    const response = await handler(create(session, body));

    expect(response.status).toBe(400);
    await expect(myWishlist(session)).resolves.toBeNull();
  });

  it("accepts a name of 100 characters", async () => {
    const session = await signUp();

    const response = await handler(
      create(session, { currency: "EUR", name: "a".repeat(100) })
    );

    expect(response.status).toBe(201);
  });

  it("refuses an id that is not a UUID", async () => {
    const session = await signUp();

    const response = await handler(rename(session, "not-a-uuid", "Name"));

    expect(response.status).toBe(400);
  });
});

describe("/api/wishlists, of another User", () => {
  it("does not give another User's Wishlist to read", async () => {
    const owner = await signUp();
    const other = await signUp();
    await createOne(owner);

    await expect(myWishlist(other)).resolves.toBeNull();
  });

  it("does not let another User rename, change or delete a Wishlist", async () => {
    const owner = await signUp();
    const other = await signUp();
    const wishlist = await createOne(owner);

    const responses = await Promise.all([
      handler(rename(other, wishlist.id, "Mine now")),
      handler(changeCurrency(other, wishlist.id, "USD")),
      handler(remove(other, wishlist.id)),
    ]);

    const bodies = await Promise.all(
      responses.map(async (response) => decodeTagged(await response.json()))
    );

    expect(responses.map(({ status }) => status)).toStrictEqual([
      404, 404, 404,
    ]);
    expect(bodies).toStrictEqual([
      { _tag: "WishlistNotFound" },
      { _tag: "WishlistNotFound" },
      { _tag: "WishlistNotFound" },
    ]);

    const unchanged = await myWishlist(owner);
    expect(unchanged).toMatchObject({ currency: "EUR", name: "Birthday" });
  });
});

describe("/api/wishlists, without a Session", () => {
  afterAll(dispose);

  it.each([
    ["read", () => mine()],
    ["create", () => create(undefined, { currency: "EUR", name: "Birthday" })],
    [
      "rename",
      () => rename(undefined, "0190a0a0-0000-7000-8000-000000000000", "Name"),
    ],
    [
      "change the currency of",
      () =>
        changeCurrency(
          undefined,
          "0190a0a0-0000-7000-8000-000000000000",
          "USD"
        ),
    ],
    ["delete", () => remove(undefined, "0190a0a0-0000-7000-8000-000000000000")],
  ])("refuses to %s a Wishlist without a Session", async (_action, make) => {
    const response = await handler(make());

    expect(response.status).toBe(401);
  });
});

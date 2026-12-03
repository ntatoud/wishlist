import { DateTime, Layer, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { DataExport } from "@wishlist/contracts/auth/data-export";

import { AppLayer } from "#/app.ts";
import {
  apiRequest,
  browserHeaders,
  cookiesOf,
  lazyWebHandler,
  signInRequest,
  signUpUser,
  TEST_APP_URL,
  TEST_PASSWORD,
  TestDatabase,
  TestEnv,
} from "#/modules/testing/index.ts";
import type { TestUser } from "#/modules/testing/index.ts";

const decodeExport = Schema.decodeUnknownSync(Schema.toCodecJson(DataExport));

const JsonObject = Schema.Record(Schema.String, Schema.Unknown);

/** The export as sent, every key kept, to see that no other field slips in. */
const decodeRawExport = Schema.decodeUnknownSync(
  Schema.Struct({
    sessions: Schema.Array(JsonObject),
    user: JsonObject,
  })
);

const decodeJsonObject = Schema.decodeUnknownSync(JsonObject);

const keysOf = (value: typeof JsonObject.Type) => Object.keys(value).toSorted();

const { handler, dispose } = lazyWebHandler(() =>
  HttpRouter.toWebHandler(
    AppLayer.pipe(Layer.provide([TestDatabase, TestEnv])),
    { disableLogger: true }
  )
);

const exportRequest = (cookie: string | undefined, password: string) =>
  apiRequest("POST", "/me/export", cookie, { password });

/** The ids of `user`'s Sessions, as an export with their password lists them. */
const sessionIdsOf = async (user: TestUser) => {
  const response = await handler(exportRequest(user.cookie, TEST_PASSWORD));

  expect(response.status).toBe(200);

  return decodeExport(await response.json())
    .sessions.map(({ id }) => id)
    .toSorted();
};

/** A 256×256 lossy WebP, a gradient made with ffmpeg and cwebp. */
const PICTURE = Uint8Array.from(
  Buffer.from(
    "UklGRsoBAABXRUJQVlA4IL4BAADwFACdASoAAQABPp1Oo04lpCMiICgAsBOJaW7hcnXuR5uWdfz/d35AHf5D9m/T2yc6iwOjrOfXaVBHdjlVaBqpRBQWd67QIvgxtG8XphkzUl3TS3wBDu5Y2CdpZbMins5PO9u0+fLMAR9ozCm/3imxYzOfc3lMeZ1ybp5b1G3pgjzrNj1DVZ6i/olEeVwiUe67cMolxgBc1ytD54Q8BGWiBdNZ8iec2O82yiZozB4bAADl8lNyh2P/5uN/0O/32+wW2e62HBc87M3znu0v8y4LnqytCPUVCbkQfjugnA+0f6uo33R9A4Dn4WLCmQzcDDA1KVWLyDbB0afYuyF0wHIJw4SugTL7KUJr91mjMUkXf2n+XWzlHVuJraLZt5xf7Rzql/Ab8I/g4/fvw1XSze0lq9pEvdXTOuv4Orbu/PnSauLeneHbm7NIc6ciGwKRsK5HAtlxoi8hAoyLtdSsHagAHyg0YKYl/t7cIGxDL6fg/tZGnNxYACeZjbdOsHlJXKBheGywfH6IGMd9CbfvSVWFCLitfEmSCuWy96g88YsAvrCQwAZTTcGkYz/GzCVp3c5IAOWaO6yQtg1fqnkQAA==",
    "base64"
  )
);

/** Sets `user`'s Profile picture to `bytes`. */
const setPicture = async (user: TestUser, bytes: Uint8Array<ArrayBuffer>) => {
  const headers = new Headers(browserHeaders);
  headers.set("content-type", "image/webp");
  headers.set("cookie", user.cookie);

  const response = await handler(
    new Request(`${TEST_APP_URL}/api/me/picture`, {
      body: bytes,
      headers,
      method: "PUT",
    })
  );

  expect(response.status).toBe(200);
};

const meStatus = async (cookie: string) => {
  const response = await handler(apiRequest("GET", "/me", cookie));

  return response.status;
};

describe("exporting one's data", () => {
  // Ivy signed up, then signed in a second time elsewhere: two Sessions.
  let ivy: TestUser;
  let otherSession = "";
  let response: Response;
  let body: unknown;

  beforeAll(async () => {
    ivy = await signUpUser(handler, "ivy", "Ivy Rose");
    otherSession = cookiesOf(
      await handler(
        signInRequest({ email: ivy.email, password: TEST_PASSWORD })
      )
    );
    response = await handler(exportRequest(ivy.cookie, TEST_PASSWORD));
    body = await response.json();
  });

  it("answers a JSON attachment named for the Handle and the day", () => {
    const exported = decodeExport(body);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/application\/json/u);
    expect(response.headers.get("content-disposition")).toBe(
      `attachment; filename="zenvie-export-ivy-${DateTime.formatIsoDateUtc(exported.exportedAt)}.json"`
    );
  });

  it("holds the format, its version, and when it was made", () => {
    expect(body).toMatchObject({ format: "zenvie-data-export", version: 1 });

    const { exportedAt } = decodeExport(body);
    const age = Date.now() - DateTime.toEpochMillis(exportedAt);

    expect(age).toBeGreaterThanOrEqual(0);
    expect(age).toBeLessThan(60_000);
  });

  it("holds the User's details", () => {
    const { user } = decodeExport(body);

    expect(user).toMatchObject({
      displayName: "Ivy Rose",
      email: "ivy@example.com",
      handle: "ivy",
      id: ivy.id,
      role: null,
    });
    expect(DateTime.toEpochMillis(user.signedUpAt)).toBeLessThanOrEqual(
      Date.now()
    );
  });

  it("holds each of the User's Sessions with their dates", () => {
    const { sessions } = decodeExport(body);

    expect(sessions).toHaveLength(2);

    for (const session of sessions) {
      const signedIn = DateTime.toEpochMillis(session.signedInAt);

      expect(DateTime.toEpochMillis(session.expiresAt)).toBeGreaterThan(
        signedIn
      );
      expect(DateTime.toEpochMillis(session.lastsUntil)).toBeGreaterThan(
        signedIn
      );
    }
  });

  it("says the User has no Profile picture", () => {
    expect(decodeExport(body).profilePicture).toBeNull();
  });

  it("holds no secret: only the fields a reader is told about", () => {
    const raw = decodeRawExport(body);

    expect(keysOf(decodeJsonObject(body))).toStrictEqual([
      "circles",
      "exportedAt",
      "format",
      "friends",
      "inviteLink",
      "profilePicture",
      "reservations",
      "secretWishes",
      "sessions",
      "user",
      "version",
      "wishlists",
    ]);
    expect(keysOf(raw.user)).toStrictEqual([
      "displayName",
      "email",
      "handle",
      "id",
      "role",
      "signedUpAt",
    ]);

    for (const session of raw.sessions) {
      expect(keysOf(session)).toStrictEqual([
        "expiresAt",
        "id",
        "lastsUntil",
        "signedInAt",
      ]);
    }

    expect(JSON.stringify(body)).not.toMatch(
      /password|digest|token|revision|record/iu
    );
  });

  it("leaves the User's Sessions as they were", async () => {
    const before = decodeExport(body)
      .sessions.map(({ id }) => id)
      .toSorted();

    await expect(sessionIdsOf(ivy)).resolves.toStrictEqual(before);
    expect(response.headers.getSetCookie()).toStrictEqual([]);
    await expect(
      Promise.all([meStatus(ivy.cookie), meStatus(otherSession)])
    ).resolves.toStrictEqual([200, 200]);
  });
});

describe("exporting one's data with a Profile picture", () => {
  let response: Response;
  let body: unknown;

  beforeAll(async () => {
    const pia = await signUpUser(handler, "pia");
    await setPicture(pia, PICTURE);
    response = await handler(exportRequest(pia.cookie, TEST_PASSWORD));
    body = await response.json();
  });

  it("holds the picture's WebP bytes as base64, with its media type", () => {
    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      profilePicture: {
        base64: Buffer.from(PICTURE).toString("base64"),
        mediaType: "image/webp",
      },
    });
    expect(decodeExport(body).profilePicture?.base64).toStrictEqual(PICTURE);
  });
});

describe("exporting one's data with a wrong password", () => {
  let zed: TestUser;

  beforeAll(async () => {
    zed = await signUpUser(handler, "zed");
  });

  it("answers 403 WrongPassword and leaves the Sessions as they were", async () => {
    const before = await sessionIdsOf(zed);

    const response = await handler(
      exportRequest(zed.cookie, "not my password")
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toStrictEqual({
      _tag: "WrongPassword",
    });
    await expect(sessionIdsOf(zed)).resolves.toStrictEqual(before);
    await expect(meStatus(zed.cookie)).resolves.toBe(200);
  });
});

describe("exporting one's data, without a Session", () => {
  afterAll(dispose);

  it("answers 401", async () => {
    const response = await handler(exportRequest(undefined, TEST_PASSWORD));

    expect(response.status).toBe(401);
  });
});

import { openAsBlob } from "node:fs";

import { PgliteClient } from "@effect/sql-pglite";
import { ConfigProvider, Effect, Layer } from "effect";
import { inject } from "vite-plus/test";

import { DEV_USER_PASSWORD } from "#/modules/auth/index.ts";
import { nameTransforms } from "#/modules/database/index.ts";
import type { Templates } from "#/modules/testing/templates.ts";

// Tests build the app as the host does (`src/handler.ts`).
export { lazyWebHandler } from "#/web-handler.ts";

/**
 * Loads a copy of the PGlite data directory `global-setup.ts` saved once for
 * the run, so no suite pays for `initdb`, the migrations or the dev Users'
 * password hashes, and none sees another's rows.
 */
const fromTemplate = (template: keyof Templates) =>
  Layer.unwrap(
    Effect.promise(
      async () => await openAsBlob(inject("databaseTemplates")[template])
    ).pipe(
      Effect.map((loadDataDir) =>
        PgliteClient.layer({ ...nameTransforms, loadDataDir })
      )
    )
  ).pipe(Layer.orDie);

/** A fresh database, no migration applied. */
export const EmptyDatabase = fromTemplate("empty");

/**
 * A fresh database, every migration applied, configured as the server's
 * client: Postgres compiled to WebAssembly, so no server is needed.
 */
export const TestDatabase = fromTemplate("migrated");

/** A fresh database holding the dev Users, as after `pnpm db:seed`. */
export const SeededDatabase = fromTemplate("seeded");

/** The origin `TestEnv` serves the app on. */
export const TEST_APP_URL = "http://localhost:3000";

/** The server `Env` of the tests: the app on loopback HTTP. */
export const TestEnv = ConfigProvider.layer(
  ConfigProvider.fromEnvRecord({ APP_URL: TEST_APP_URL })
);

/** What the web app sends: its own origin, and the CSRF header of its client. */
export const browserHeaders = {
  "content-type": "application/json",
  origin: TEST_APP_URL,
  "x-effect-auth-csrf": "1",
};

/** A value of a JSON body: what `JSON.stringify` sends as is. */
type JsonValue =
  | string
  | number
  | boolean
  | null
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

/** A JSON body the tests send. */
export type ApiBody = Readonly<Record<string, JsonValue>>;

/**
 * A request to the API as the web app sends it: `method` on `/api<path>`,
 * with the Session `cookie` when given and `body` as JSON.
 */
export const apiRequest = (
  method: string,
  path: string,
  cookie?: string,
  body?: ApiBody
): Request => {
  const headers = new Headers(browserHeaders);

  if (cookie !== undefined) {
    headers.set("cookie", cookie);
  }

  const init: RequestInit = { headers, method };

  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }

  return new Request(`${TEST_APP_URL}/api${path}`, init);
};

let handles = 0;

/** A Sign-up request, as the web app sends it; a Handle no other test takes by default. */
export const signUpRequest = (body: {
  readonly email: string;
  readonly displayName: string;
  readonly handle?: string;
  readonly password: string;
}): Request => {
  handles += 1;

  return new Request(`${TEST_APP_URL}/api/auth/sign-up`, {
    body: JSON.stringify({ handle: `user_${handles}`, ...body }),
    headers: browserHeaders,
    method: "POST",
  });
};

/** The `name=value` pairs of the response's cookies, as a browser sends them back. */
export const cookiesOf = (response: Response): string =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

/** A Sign-in request to yielded's endpoint, by email; a dev User's password by default. */
export const signInRequest = (body: {
  readonly email: string;
  readonly password?: string;
}): Request =>
  new Request(`${TEST_APP_URL}/api/auth/signIn`, {
    body: JSON.stringify({
      payload: {
        email: body.email,
        password: body.password ?? DEV_USER_PASSWORD,
      },
    }),
    headers: browserHeaders,
    method: "POST",
  });

import { PgliteClient } from "@effect/sql-pglite";
import { ConfigProvider, Layer } from "effect";

import { DEV_USER_PASSWORD, seedDevUsers } from "#/modules/auth/index.ts";
import { migrate, nameTransforms } from "#/modules/database/index.ts";

/**
 * A fresh database, every migration applied, configured as the server's
 * client: Postgres compiled to WebAssembly, so no server is needed.
 */
export const TestDatabase = Layer.effectDiscard(migrate).pipe(
  Layer.provideMerge(PgliteClient.layer(nameTransforms)),
  Layer.orDie
);

/** A fresh database holding the dev Users, as after `pnpm db:seed`. */
export const SeededDatabase = Layer.effectDiscard(seedDevUsers).pipe(
  Layer.provideMerge(TestDatabase)
);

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

/** A JSON body the tests send: flat fields. */
export type ApiBody = Readonly<Record<string, string | number | null>>;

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

interface WebHandler {
  readonly handler: (request: Request) => Promise<Response>;
  readonly dispose: () => Promise<void>;
}

/**
 * The Web handler that `make` builds, built on its first request: `lazyWebHandler(() => HttpRouter.toWebHandler(...))`.
 * `toWebHandler` builds its layer at once, so a test file of several describe blocks would boot all their PGlite
 * databases together, and its first test would wait for every one of them.
 */
export const lazyWebHandler = (make: () => WebHandler): WebHandler => {
  let built: WebHandler | undefined;

  return {
    dispose: async () => {
      await built?.dispose();
    },
    handler: async (request) => {
      built ??= make();

      return await built.handler(request);
    },
  };
};

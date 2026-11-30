import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { User } from "@wishlist/contracts/auth/current-user";
import { handler } from "@wishlist/server/handler";
import { Schema } from "effect";

const UNAUTHORIZED = 401;

const decodeUser = Schema.decodeUnknownSync(Schema.toCodecJson(User));

/**
 * The User of the incoming request's Session, or `null` without one. Runs on
 * the server, during server rendering as on a client navigation: it hands the
 * request's cookies to `GET /api/auth/me` in process, so the Session is
 * verified by the API itself.
 */
export const getCurrentUser = createServerFn({ method: "GET" }).handler(
  async (): Promise<typeof User.Type | null> => {
    const request = getRequest();
    const cookie = request.headers.get("cookie");

    const response = await handler(
      new Request(new URL("/api/auth/me", request.url), {
        headers: cookie === null ? {} : { cookie },
      })
    );

    if (response.status === UNAUTHORIZED) {
      return null;
    }

    if (!response.ok) {
      throw new Error(
        `Could not read the current User: /api/auth/me answered ${response.status}.`
      );
    }

    return decodeUser(await response.json());
  }
);

import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { NewPlaceholder, Placeholder } from "#/placeholders/placeholder.ts";

/** Only for a signed-in User: without a Session, every endpoint answers 401. */
export class PlaceholdersApi extends HttpApiGroup.make("placeholders")
  .add(
    HttpApiEndpoint.get("list", "/placeholders", {
      success: Schema.Array(Placeholder),
    })
  )
  .add(
    HttpApiEndpoint.post("create", "/placeholders", {
      payload: NewPlaceholder,
      success: Placeholder.pipe(HttpApiSchema.status(201)),
    })
  )
  .middleware(Authenticated) {}

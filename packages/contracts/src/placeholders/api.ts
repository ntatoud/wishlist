import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";

import { NewPlaceholder, Placeholder } from "#/placeholders/placeholder.ts";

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
  ) {}

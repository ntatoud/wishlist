import { Schema } from "effect";
import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import {
  Circle,
  CircleId,
  CircleInput,
  CircleLimitReached,
  CircleNameTaken,
  CircleNotFound,
  MAX_CIRCLES,
} from "#/circles/circle.ts";
import { HTTP_CONFLICT, HTTP_CREATED, HTTP_NOT_FOUND } from "#/http-status.ts";

const params = { id: CircleId };

const notFound = CircleNotFound.pipe(HttpApiSchema.status(HTTP_NOT_FOUND));

const nameTaken = CircleNameTaken.pipe(HttpApiSchema.status(HTTP_CONFLICT));

const limitReached = CircleLimitReached.pipe(
  HttpApiSchema.status(HTTP_CONFLICT)
);

export class CirclesApi extends HttpApiGroup.make("circles")
  .add(
    HttpApiEndpoint.get("list", "/circles", {
      success: Schema.Array(Circle),
    })
      .annotate(RequiredPermission, "circles:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The signed-in User's Circles, by name in any letter case, each with how many Friends it holds.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("create", "/circles", {
      error: [nameTaken, limitReached],
      payload: CircleInput,
      success: Circle.pipe(HttpApiSchema.status(HTTP_CREATED)),
    })
      .annotate(RequiredPermission, "circles:create")
      .annotateMerge(
        OpenApi.annotations({
          description: `Creates an empty Circle. 409 when another of the caller's Circles holds the name in any letter case, or when they already hold ${MAX_CIRCLES}.`,
        })
      )
  )
  .add(
    HttpApiEndpoint.put("rename", "/circles/:id/name", {
      error: [notFound, nameTaken],
      params,
      payload: CircleInput,
      success: Circle,
    })
      .annotate(RequiredPermission, "circles:update")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Renames the Circle. 409 when another of the caller's Circles holds the name in any letter case.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("delete", "/circles/:id", {
      error: notFound,
      params,
    })
      .annotate(RequiredPermission, "circles:delete")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Deletes the Circle. Its Friends stay the caller's Friends.",
        })
      )
  )
  .middleware(Authenticated)
  .annotateMerge(
    OpenApi.annotations({
      description:
        "The signed-in User's Circles: named sets of their Friends, private to them. An id that is not one of the caller's Circles answers 404, whoever owns it; no endpoint tells a Friend which Circles they are in.",
    })
  ) {}

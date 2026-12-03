import { Schema } from "effect";
import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";

import { HTTP_NOT_FOUND } from "#/http-status.ts";
import {
  PictureNotFound,
  ProfilePictureBytes,
} from "#/profile-pictures/profile-picture.ts";

export class ProfilePicturesApi extends HttpApiGroup.make("profilePictures")
  .add(
    HttpApiEndpoint.get("picture", "/users/:id/picture/:hash", {
      error: PictureNotFound.pipe(HttpApiSchema.status(HTTP_NOT_FOUND)),
      params: { hash: Schema.String, id: Schema.String.check(Schema.isUUID()) },
      success: HttpApiSchema.WithHeaders(ProfilePictureBytes, {
        "cache-control": Schema.String,
        "netlify-cdn-cache-control": Schema.String,
      }),
    }).annotateMerge(
      OpenApi.annotations({
        description:
          "A User's Profile picture, a WebP, for anyone, without a Session: the hash changes with the picture, so the answer is cached forever, by the CDN as by the browser (ADR 0012). 404 PictureNotFound when the User has no picture or another one than the hash names.",
      })
    )
  )
  .annotateMerge(
    OpenApi.annotations({
      description:
        "Profile pictures: anyone reads one by its User and its hash. A User sets their own with `me.setPicture`.",
      // Its own group, not UsersApi, whose Session is required on every endpoint;
      // titled to sit next to it in the docs. An OpenAPI tag name must be unique.
      title: "users: pictures",
    })
  ) {}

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
  HTTP_NOT_FOUND,
  HTTP_UNPROCESSABLE_CONTENT,
  HTTP_UNSUPPORTED_MEDIA_TYPE,
} from "#/http-status.ts";
import { PictureBodyLimit, tooLarge } from "#/profile-pictures/body-limit.ts";
import {
  PictureNotFound,
  PictureNotWebp,
  PictureWrongSize,
  PROFILE_PICTURE_TYPE,
  ProfilePictureBytes,
  ProfilePictureHash,
} from "#/profile-pictures/profile-picture.ts";

/** A WebP body, sent and answered as its raw bytes. */
const webp = ProfilePictureBytes.pipe(
  HttpApiSchema.asUint8Array({ contentType: PROFILE_PICTURE_TYPE })
);

export class ProfilePicturesApi extends HttpApiGroup.make("profilePictures")
  .add(
    HttpApiEndpoint.put("set", "/me/picture", {
      error: [
        tooLarge,
        PictureNotWebp.pipe(HttpApiSchema.status(HTTP_UNSUPPORTED_MEDIA_TYPE)),
        PictureWrongSize.pipe(HttpApiSchema.status(HTTP_UNPROCESSABLE_CONTENT)),
      ],
      payload: webp,
      success: ProfilePictureHash,
    })
      .annotate(RequiredPermission, "me:update")
      .middleware(Authenticated)
      .middleware(PictureBodyLimit)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Sets or replaces the signed-in User's Profile picture with the body, a 256×256 WebP of at most 200 KB, and answers its new hash. 413 PictureTooLarge, 415 PictureNotWebp (by its first bytes) and 422 PictureWrongSize, changing nothing; 401 without a Session.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("picture", "/users/:id/picture/:hash", {
      error: PictureNotFound.pipe(HttpApiSchema.status(HTTP_NOT_FOUND)),
      params: { hash: Schema.String, id: Schema.String.check(Schema.isUUID()) },
      success: HttpApiSchema.WithHeaders(webp, {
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
        "Profile pictures: a User sets their own, and anyone reads one by its User and its hash.",
      // Its own group, not UsersApi, whose Session is required on every endpoint;
      // titled to sit next to it in the docs. An OpenAPI tag name must be unique.
      title: "users: pictures",
    })
  ) {}

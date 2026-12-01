import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import { UserListItem } from "#/users/user-list-item.ts";

export class UsersApi extends HttpApiGroup.make("users")
  .add(
    HttpApiEndpoint.get("list", "/users", {
      success: Schema.Array(UserListItem),
    })
      .annotate(RequiredPermission, "users:list")
      .annotateMerge(
        OpenApi.annotations({
          description: "Every User, oldest first.",
        })
      )
  )
  .middleware(Authenticated)
  .annotateMerge(
    OpenApi.annotations({
      description:
        "Managing Users, for an Admin: without a Session, every endpoint answers 401; without its Permission, 403.",
    })
  ) {}

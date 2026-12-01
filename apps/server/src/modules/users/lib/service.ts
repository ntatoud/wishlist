import { Context, Effect, Layer, Schema } from "effect";
import { SqlSchema } from "effect/sql";

import { UserListItem } from "@wishlist/contracts/users/user-list-item";
import { executor } from "@wishlist/effect-kysely/kysely";
import { dying } from "@wishlist/effect-kysely/query";

import { db } from "#/modules/database/index.ts";

// A SqlError, or a row that does not decode, is a defect: the endpoint
// declares no error for it, so it answers 500.
export class Users extends Context.Service<
  Users,
  {
    /** Every User, the oldest first, disabled ones included. */
    readonly list: Effect.Effect<readonly (typeof UserListItem.Type)[]>;
  }
>()("@wishlist/server/users/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* layer() {
      const execute = yield* executor;

      const all = dying(
        SqlSchema.findAll({
          Request: Schema.Void,
          Result: UserListItem,
          execute: () =>
            execute(
              db
                .selectFrom("users")
                .select(["id", "displayName", "email", "handle"])
                .orderBy("createdAt")
                .orderBy("id")
            ),
        })
      );

      return Users.of({
        list: all(undefined).pipe(Effect.withSpan("Users.list")),
      });
    })
  );
}

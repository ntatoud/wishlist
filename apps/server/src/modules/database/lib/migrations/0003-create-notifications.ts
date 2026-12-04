import { Effect } from "effect";
import { sql } from "kysely";

import { executor, postgres } from "@zenvie/effect-kysely/kysely";

const { schema } = postgres();

/**
 * `notifications`, what the app leaves one User about another's action: a
 * kind and the id of its subject, never text, which the reader's Language
 * words at render. `read_at` is null while unread. An unread one of the same
 * kind and subject is updated in place, which the partial unique index
 * enforces; read ones are never changed, so they may repeat.
 */
export const createNotifications = Effect.gen(function* createNotifications() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("notifications")
      .addColumn("id", "uuid", (column) =>
        column.primaryKey().defaultTo(sql`uuidv7()`)
      )
      .addColumn("user_id", "uuid", (column) =>
        column.notNull().references("users.id").onDelete("cascade")
      )
      .addColumn("kind", "text", (column) => column.notNull())
      .addColumn("subject_id", "uuid", (column) => column.notNull())
      .addColumn("read_at", "timestamptz")
      .addColumn("updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
  );

  yield* execute(
    schema
      .createIndex("notifications_unread_subject")
      .on("notifications")
      .columns(["user_id", "kind", "subject_id"])
      .unique()
      .where(sql.ref("read_at"), "is", null)
  );

  yield* execute(
    schema
      .createIndex("notifications_user_id_updated_at")
      .on("notifications")
      .columns(["user_id", "updated_at"])
  );
});

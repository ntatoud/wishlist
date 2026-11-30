import { Effect } from "effect";
import { sql } from "kysely";
import type { CreateTableBuilder } from "kysely";

import { executor, postgres } from "@wishlist/effect-kysely/kysely";

const { schema } = postgres();

type Table<C extends string> = CreateTableBuilder<string, C>;

/** A User id in yielded's tables: it references `users`. */
const subjectId = <C extends string>(table: Table<C>) =>
  table.addColumn("subject_id", "uuid", (column) =>
    column.notNull().references("users.id").onDelete("cascade")
  );

const text =
  <N extends string>(name: N) =>
  <C extends string>(table: Table<C>) =>
    table.addColumn(name, "text", (column) => column.notNull());

const integer =
  <N extends string>(name: N) =>
  <C extends string>(table: Table<C>) =>
    table.addColumn(name, "bigint", (column) => column.notNull());

const flag =
  <N extends string>(name: N) =>
  <C extends string>(table: Table<C>) =>
    table.addColumn(name, "boolean", (column) => column.notNull());

/**
 * `users`, each with a unique Handle, and yielded's tables under the prefix `auth_`, laid out as
 * `AuthPersistence.managed` names them (`modules/auth`): its columns, unique
 * keys and indexes. Its instants are epoch milliseconds, in `bigint`s.
 */
export const createUsersAndAuth = Effect.gen(function* createUsersAndAuth() {
  const execute = yield* executor;

  yield* execute(
    schema
      .createTable("users")
      .addColumn("id", "uuid", (column) =>
        column.notNull().defaultTo(sql`uuidv7()`)
      )
      .addColumn("email", "text", (column) => column.notNull())
      .addColumn("display_name", "text", (column) => column.notNull())
      .addColumn("handle", "text", (column) => column.notNull())
      .addColumn("enabled", "boolean", (column) =>
        column.notNull().defaultTo(true)
      )
      .addColumn("auth_revision", "text", (column) => column.notNull())
      .addColumn("created_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addColumn("updated_at", "timestamptz", (column) =>
        column.notNull().defaultTo(sql`now()`)
      )
      .addPrimaryKeyConstraint("users_pkey", ["id"])
      .addUniqueConstraint("users_email_key", ["email"])
      .addUniqueConstraint("users_handle_key", ["handle"])
      // `HANDLE_PATTERN` of the contract: stored lowercase, so the unique key
      // holds whatever the letter case.
      .addCheckConstraint(
        "users_handle_format",
        sql`handle ~ '^[a-z][a-z0-9_]{2,19}$'`
      )
  );

  yield* execute(
    schema
      .createTable("auth_identifiers")
      .$call(text("namespace"))
      .$call(text("value"))
      .addColumn("module_id", "text")
      .addColumn("credential_id", "text")
      .$call(subjectId)
      .$call(text("revision"))
      .addColumn("verified_at", "bigint")
      .$call(flag("active"))
      .addUniqueConstraint("auth_identifiers_namespace_value_key", [
        "namespace",
        "value",
      ])
  );
  yield* execute(
    schema
      .createIndex("auth_identifiers_subject_idx")
      .on("auth_identifiers")
      .columns(["subject_id", "namespace", "value"])
  );

  yield* execute(
    schema
      .createTable("auth_credentials")
      .$call(text("credential_id"))
      .$call(subjectId)
      .$call(text("revision"))
      .$call(flag("active"))
      .addUniqueConstraint("auth_credentials_credential_id_key", [
        "credential_id",
      ])
  );
  yield* execute(
    schema
      .createIndex("auth_credentials_subject_idx")
      .on("auth_credentials")
      .columns(["subject_id", "active", "credential_id"])
  );

  yield* execute(
    schema
      .createTable("auth_passwords")
      .$call(text("module_id"))
      .$call(subjectId)
      .$call(text("credential_id"))
      .$call(text("credential_revision"))
      .$call(text("verifier_version"))
      .$call(text("verifier"))
      .$call(text("normalization"))
      .addUniqueConstraint("auth_passwords_module_subject_key", [
        "module_id",
        "subject_id",
      ])
      .addUniqueConstraint("auth_passwords_module_credential_key", [
        "module_id",
        "credential_id",
      ])
  );

  yield* execute(
    schema
      .createTable("auth_sessions")
      .$call(text("session_id"))
      .$call(subjectId)
      .$call(text("digest"))
      .$call(text("security_revision"))
      .$call(integer("issued_at"))
      .$call(integer("expires_at"))
      .$call(integer("absolute_expires_at"))
      .$call(text("record"))
      .addUniqueConstraint("auth_sessions_session_id_key", ["session_id"])
      .addUniqueConstraint("auth_sessions_digest_key", ["digest"])
  );
  yield* execute(
    schema
      .createIndex("auth_sessions_subject_idx")
      .on("auth_sessions")
      .columns(["subject_id", "security_revision", "session_id"])
  );

  // A pending step of a sign-in; its subject is not always a User yet.
  yield* execute(
    schema
      .createTable("auth_pending")
      .$call(text("module_id"))
      .$call(text("kind"))
      .$call(text("digest"))
      .$call(text("version"))
      .$call(text("flow_id"))
      .$call(text("subject_id"))
      .$call(text("binding_digest"))
      .$call(text("snapshot"))
      .$call(integer("expires_at"))
      .$call(integer("attempt_limit"))
      .$call(integer("failed_attempts"))
      .$call(flag("consumed"))
      .addUniqueConstraint("auth_pending_digest_key", ["digest"])
  );
  yield* execute(
    schema
      .createIndex("auth_pending_expiry_idx")
      .on("auth_pending")
      .columns(["module_id", "expires_at", "digest"])
  );

  // Password reset proofs: created because yielded's registration needs a
  // reset configured, unused while no reset action is offered.
  yield* execute(
    schema
      .createTable("auth_proofs")
      .$call(text("module_id"))
      .$call(text("purpose"))
      .$call(text("series_key"))
      .$call(text("proof_id"))
      .$call(text("binding"))
      .$call(text("verifier_key_id"))
      .$call(text("verifier_digest"))
      .$call(integer("issued_at"))
      .$call(integer("expires_at"))
      .$call(integer("failed_attempts"))
      .addUniqueConstraint("auth_proofs_series_key", [
        "module_id",
        "purpose",
        "series_key",
      ])
      .addUniqueConstraint("auth_proofs_proof_id_key", [
        "module_id",
        "proof_id",
      ])
  );
});

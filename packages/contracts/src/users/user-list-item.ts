import { Schema } from "effect";

/** A User as an Admin sees them in the list of Users. */
export const UserListItem = Schema.Struct({
  displayName: Schema.String,
  email: Schema.String,
  handle: Schema.String,
  id: Schema.String,
});

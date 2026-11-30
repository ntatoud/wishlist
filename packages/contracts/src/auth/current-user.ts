import { Context, Schema } from "effect";

/** The signed-in User, as the app shows them. */
export const User = Schema.Struct({
  displayName: Schema.String,
  id: Schema.String,
});

/** The User of the request's Session, given to every handler behind `Authenticated`. */
export class CurrentUser extends Context.Service<
  CurrentUser,
  typeof User.Type
>()("@wishlist/contracts/auth/CurrentUser") {}

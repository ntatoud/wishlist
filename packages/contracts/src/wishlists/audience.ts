import { Schema } from "effect";

import { validationMessage } from "#/validation-message.ts";

const Id = Schema.String.check(Schema.isUUID());

/** Every Friend of the Owner sees the Wishlist: the default. */
export const AllFriends = Schema.Struct({
  kind: Schema.Literal("all-friends"),
});

/** Only the Owner sees the Wishlist. */
export const OnlyMe = Schema.Struct({ kind: Schema.Literal("only-me") });

/**
 * The Friends in at least one of `circleIds`, the Owner's Circles, and the
 * Friends `friendIds` names see the Wishlist. Names at least one of either.
 */
export const Some = Schema.Struct({
  circleIds: Schema.Array(Id),
  friendIds: Schema.Array(Id),
  kind: Schema.Literal("some"),
}).check(
  Schema.makeFilter(
    ({ circleIds, friendIds }) => circleIds.length + friendIds.length > 0,
    validationMessage("validation_audience_empty")
  )
);

// Plain structs, not classes: a client sends them as object literals.
/** Who among the Owner's Friends sees a Wishlist. */
export const Audience = Schema.Union([AllFriends, OnlyMe, Some]);

/** What a change of Audience sends. */
export const SetAudience = Schema.Struct({ audience: Audience });

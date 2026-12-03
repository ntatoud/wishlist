import { Schema } from "effect";

import { validationMessage } from "@wishlist/contracts/validation-message";
import type {
  Audience,
  OwnedAudience,
} from "@wishlist/contracts/wishlists/audience";
import { AudienceKind } from "@wishlist/contracts/wishlists/audience";

/**
 * An Audience as a form holds it: the kind, and the Circles and Friends a Some
 * names, kept while another kind is chosen so switching back loses no tick.
 */
export const AudienceDraft = Schema.Struct({
  circleIds: Schema.Array(Schema.String),
  friendIds: Schema.Array(Schema.String),
  kind: AudienceKind,
});

type AudienceValues = typeof AudienceDraft.Type;

/**
 * Refuses a Some naming nobody. Checked on the whole form, not on `audience`:
 * no field renders `audience` itself, so the form shows the message above its
 * submit button.
 */
export const namesSomebody = Schema.makeFilter(
  ({ audience }: { readonly audience: AudienceValues }) =>
    audience.kind !== "some" ||
    audience.circleIds.length + audience.friendIds.length > 0,
  validationMessage("validation_audience_empty")
);

/** The draft of a new Wishlist: All Friends, the default. */
export const ALL_FRIENDS_DRAFT: AudienceValues = {
  circleIds: [],
  friendIds: [],
  kind: "all-friends",
};

export const draftOf = (audience: typeof OwnedAudience.Type): AudienceValues =>
  audience.kind === "some"
    ? {
        circleIds: audience.circleIds,
        friendIds: audience.friendIds,
        kind: audience.kind,
      }
    : { ...ALL_FRIENDS_DRAFT, ...audience };

/** What the API takes: a Some's ids, and none for another kind. */
export const audienceOf = ({
  circleIds,
  friendIds,
  kind,
}: AudienceValues): typeof Audience.Type =>
  kind === "some" ? { circleIds, friendIds, kind } : { kind };

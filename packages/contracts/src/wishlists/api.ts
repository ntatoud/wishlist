import { Schema } from "effect";
import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
import { CircleNotFound } from "#/circles/circle.ts";
import { FriendNotFound } from "#/friends/friend.ts";
import {
  HTTP_CONFLICT,
  HTTP_CREATED,
  HTTP_FORBIDDEN,
  HTTP_NOT_FOUND,
} from "#/http-status.ts";
import { ArchivedWish, ArchiveWish } from "#/wishlists/archived-wish.ts";
import { SetAudience } from "#/wishlists/audience.ts";
import {
  FriendSecretWish,
  FriendWishlist,
  FriendWishlistList,
  OpenedFriendWishlist,
} from "#/wishlists/friend-wishlist.ts";
import { ListedWishlist } from "#/wishlists/listed-wishlist.ts";
import {
  MyReservation,
  OwnWish,
  ReservationInput,
  ReservationNotFound,
  WishAlreadyReserved,
  WishArchived,
} from "#/wishlists/reservation.ts";
import { ReservedGroup, ReservationStillLive } from "#/wishlists/reserved.ts";
import {
  SecretWishInput,
  SecretWishReserved,
} from "#/wishlists/secret-wish.ts";
import {
  OwnedWish,
  WishId,
  WishInput,
  WishNotFound,
} from "#/wishlists/wish.ts";
import {
  ChangeCurrency,
  NewWishlist,
  Rename,
  SetEventDate,
  Wishlist,
  WISHLIST_LIMIT,
  WishlistId,
  WishlistLimitReached,
  WishlistNotFound,
} from "#/wishlists/wishlist.ts";

const params = { id: WishlistId };

const notFound = WishlistNotFound.pipe(HttpApiSchema.status(HTTP_NOT_FOUND));

const wishParams = { id: WishId };

const friendNotFound = FriendNotFound.pipe(
  HttpApiSchema.status(HTTP_NOT_FOUND)
);

const circleNotFound = CircleNotFound.pipe(
  HttpApiSchema.status(HTTP_NOT_FOUND)
);

const wishNotFound = WishNotFound.pipe(HttpApiSchema.status(HTTP_NOT_FOUND));

const reservationNotFound = ReservationNotFound.pipe(
  HttpApiSchema.status(HTTP_NOT_FOUND)
);

const wishArchived = WishArchived.pipe(HttpApiSchema.status(HTTP_CONFLICT));

export class WishlistsApi extends HttpApiGroup.make("wishlists")
  .add(
    HttpApiEndpoint.get("list", "/wishlists", {
      success: Schema.Array(ListedWishlist),
    })
      .annotate(RequiredPermission, "wishlists:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The signed-in User's live Wishlists: upcoming ones, soonest event date first; then undated ones, newest first; then past ones, most recent event date first. A Wishlist is past once its event date is before today in UTC.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("mine", "/wishlists/mine", {
      success: Schema.NullOr(Wishlist),
    })
      .annotate(RequiredPermission, "wishlists:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The first of the signed-in User's Wishlists in the order of `GET /wishlists`, or `null` when they have none. Kept until the web moves to the list.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("create", "/wishlists", {
      error: [
        WishlistLimitReached.pipe(HttpApiSchema.status(HTTP_CONFLICT)),
        circleNotFound,
        friendNotFound,
      ],
      payload: NewWishlist,
      success: Wishlist.pipe(HttpApiSchema.status(HTTP_CREATED)),
    })
      .annotate(RequiredPermission, "wishlists:create")
      .annotateMerge(
        OpenApi.annotations({
          description: `Creates a Wishlist of the signed-in User, shown to All Friends unless \`audience\` says otherwise. 404 when a Some names a Circle or a Friend that is not the caller's; 409 when they already have ${WISHLIST_LIMIT} live Wishlists, the most a User may own; a deleted one does not count.`,
        })
      )
  )
  .add(
    HttpApiEndpoint.put("rename", "/wishlists/:id/name", {
      error: notFound,
      params,
      payload: Rename,
      success: Wishlist,
    })
      .annotate(RequiredPermission, "wishlists:update")
      .annotateMerge(
        OpenApi.annotations({
          description: "Renames the Wishlist.",
        })
      )
  )
  .add(
    HttpApiEndpoint.put("changeCurrency", "/wishlists/:id/currency", {
      error: notFound,
      params,
      payload: ChangeCurrency,
      success: Wishlist,
    })
      .annotate(RequiredPermission, "wishlists:update")
      .annotateMerge(
        OpenApi.annotations({
          description: "Changes the currency of the Wishlist's prices.",
        })
      )
  )
  .add(
    HttpApiEndpoint.put("setEventDate", "/wishlists/:id/event-date", {
      error: notFound,
      params,
      payload: SetEventDate,
      success: Wishlist,
    })
      .annotate(RequiredPermission, "wishlists:update")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Sets the event date of the Wishlist, or clears it with null. For information only.",
        })
      )
  )
  .add(
    HttpApiEndpoint.put("setAudience", "/wishlists/:id/audience", {
      error: [notFound, circleNotFound, friendNotFound],
      params,
      payload: SetAudience,
      success: Wishlist,
    })
      .annotate(RequiredPermission, "wishlists:update")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Sets who among the caller's Friends sees the Wishlist: All Friends, Only me, or Some, naming at least one of the caller's Circles or Friends. 404 for a Circle or a Friend that is not the caller's, whoever it is.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("delete", "/wishlists/:id", {
      error: notFound,
      params,
    })
      .annotate(RequiredPermission, "wishlists:delete")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Deletes the Wishlist. It no longer counts toward the one-Wishlist limit.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("wishes", "/wishlists/:id/wishes", {
      error: notFound,
      params,
      success: Schema.Array(OwnedWish),
    })
      .annotate(RequiredPermission, "wishes:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The live Wishes of the Wishlist that are not archived, newest first.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("addWish", "/wishlists/:id/wishes", {
      error: notFound,
      params,
      payload: WishInput,
      success: OwnedWish.pipe(HttpApiSchema.status(HTTP_CREATED)),
    })
      .annotate(RequiredPermission, "wishes:create")
      .annotateMerge(
        OpenApi.annotations({
          description: "Adds a Wish to the Wishlist.",
        })
      )
  )
  .add(
    HttpApiEndpoint.put("editWish", "/wishes/:id", {
      error: wishNotFound,
      params: wishParams,
      payload: WishInput,
      success: OwnedWish,
    })
      .annotate(RequiredPermission, "wishes:update")
      .annotateMerge(
        OpenApi.annotations({
          description: "Replaces a Wish's fields.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("deleteWish", "/wishes/:id", {
      error: wishNotFound,
      params: wishParams,
    })
      .annotate(RequiredPermission, "wishes:delete")
      .annotateMerge(
        OpenApi.annotations({
          description: "Deletes a Wish.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("archiveWish", "/wishes/:id/archive", {
      error: wishNotFound,
      params: wishParams,
      payload: ArchiveWish,
      success: ArchivedWish,
    })
      .annotate(RequiredPermission, "wishes:archive")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Archives a live Wish with a reason, moving it to History. 404 for a Wish already archived.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("restoreWish", "/wishes/:id/archive", {
      error: wishNotFound,
      params: wishParams,
      success: OwnedWish,
    })
      .annotate(RequiredPermission, "wishes:archive")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Restores an archived Wish to the Wishlist. 404 for a Wish that is not archived.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("history", "/wishlists/:id/history", {
      error: notFound,
      params,
      success: Schema.Array(ArchivedWish),
    })
      .annotate(RequiredPermission, "wishes:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The archived Wishes of the Wishlist, with their reason, most recently archived first.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("friendWishlist", "/friends/:handle/wishlist", {
      error: friendNotFound,
      params: { handle: Schema.String },
      success: FriendWishlist,
    })
      .annotate(RequiredPermission, "friend-wishlists:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "A Friend's first Wishlist in the order of `GET /friends/:handle/wishlists`, among those whose Audience includes the caller, by their Handle in any letter case: its Owner, then its live Wishes not archived, newest first, each with its Reservation; apart from them, the Secret Wishes Friends added, each with who added it. `wishlist` is null while the caller sees none. Each Wishlist says only whether it is shared with all Friends. 404 for a User who is not a Friend, the caller included.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("friendWishlists", "/friends/:handle/wishlists", {
      error: friendNotFound,
      params: { handle: Schema.String },
      success: FriendWishlistList,
    })
      .annotate(RequiredPermission, "friend-wishlists:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "A Friend, by their Handle in any letter case, and their live Wishlists whose Audience includes the caller, each saying only whether it is shared with all Friends: upcoming dated ones, soonest first; then undated ones, newest first; then past ones, most recent date first. A Wishlist is past once its event date is before today (UTC). 404 for a User who is not a Friend, the caller included.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get(
      "openFriendWishlist",
      "/friends/:handle/wishlists/:id",
      {
        error: friendNotFound,
        params: { handle: Schema.String, id: WishlistId },
        success: OpenedFriendWishlist,
      }
    )
      .annotate(RequiredPermission, "friend-wishlists:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "One live Wishlist of a Friend, by their Handle in any letter case: its Owner, then its live Wishes not archived, newest first, each with its Reservation; apart from them, the Secret Wishes Friends added, each with who added it. The same 404 for a User who is not a Friend, the caller included, and for a Wishlist deleted, unknown, another Owner's, or outside the caller's Audience.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post("reserveWish", "/wishes/:id/reservation", {
      error: [
        wishNotFound,
        WishAlreadyReserved.pipe(HttpApiSchema.status(HTTP_CONFLICT)),
        OwnWish.pipe(HttpApiSchema.status(HTTP_FORBIDDEN)),
        wishArchived,
      ],
      params: wishParams,
      payload: ReservationInput,
      success: MyReservation.pipe(HttpApiSchema.status(HTTP_CREATED)),
    })
      .annotate(RequiredPermission, "reservations:create")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Reserves a Wish of a Friend, with an optional comment: trimmed, empty means none. 404 for a Wish that is not a Friend's live Wish, or whose Wishlist's Audience leaves out the caller; 403 for the caller's own; 409 when someone already reserved it, or when it is archived.",
        })
      )
  )
  .add(
    HttpApiEndpoint.put("editReservation", "/wishes/:id/reservation", {
      error: [wishNotFound, reservationNotFound],
      params: wishParams,
      payload: ReservationInput,
      success: MyReservation,
    })
      .annotate(RequiredPermission, "reservations:update")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Replaces the comment of the caller's Reservation of a Friend's Wish. 404 when the caller did not reserve it, or once its Wishlist's Audience leaves them out.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("cancelReservation", "/wishes/:id/reservation", {
      error: [wishNotFound, reservationNotFound, wishArchived],
      params: wishParams,
    })
      .annotate(RequiredPermission, "reservations:delete")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Cancels the caller's Reservation of a Friend's Wish, even once its Wishlist's Audience leaves them out. 404 when the caller did not reserve it, the same 404 as an unknown Wish for one outside their Audience; 409 once the Wish is archived.",
        })
      )
  )
  .add(
    HttpApiEndpoint.get("reserved", "/reservations", {
      success: Schema.Array(ReservedGroup),
    })
      .annotate(RequiredPermission, "reservations:read")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "The caller's Reservations, grouped by the Owner of their Wish, by Owner name: active, archived with the reason, or left on a deleted Wish or Wishlist. Active ones come first, then archived, then deleted; newest first within each.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("dismissReservation", "/reservations/:id", {
      error: [
        reservationNotFound,
        ReservationStillLive.pipe(HttpApiSchema.status(HTTP_CONFLICT)),
      ],
      params: wishParams,
    })
      .annotate(RequiredPermission, "reservations:delete")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Dismisses the caller's Reservation of a deleted Wish, or of a Wish on a deleted Wishlist, by the Wish's id: the Reservation is deleted. 404 when the caller has no Reservation of it; 409 while the Wish is still on its Wishlist, archived or not.",
        })
      )
  )
  .add(
    HttpApiEndpoint.post(
      "addSecretWish",
      "/friends/:handle/wishlists/:id/secret-wishes",
      {
        error: friendNotFound,
        params: { handle: Schema.String, id: WishlistId },
        payload: SecretWishInput,
        success: FriendSecretWish.pipe(HttpApiSchema.status(HTTP_CREATED)),
      }
    )
      .annotate(RequiredPermission, "secret-wishes:create")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Adds a Secret Wish to a Friend's live Wishlist, by their Handle in any letter case: the Owner never learns it exists. Reserved by the caller unless `reserve` is false. The same 404 as `GET /friends/:handle/wishlists/:id`: for a User who is not a Friend, the caller included, and for a Wishlist deleted, unknown, another Owner's, Only me, or outside the caller's Audience.",
        })
      )
  )
  .add(
    HttpApiEndpoint.put("editSecretWish", "/secret-wishes/:id", {
      error: wishNotFound,
      params: wishParams,
      payload: SecretWishInput,
      success: FriendSecretWish,
    })
      .annotate(RequiredPermission, "secret-wishes:update")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Replaces the fields of a Secret Wish the caller added; `reserve` is ignored. 404 for one another Friend added, an Owner's Wish, or once its Wishlist's Audience leaves the caller out.",
        })
      )
  )
  .add(
    HttpApiEndpoint.delete("deleteSecretWish", "/secret-wishes/:id", {
      error: [
        wishNotFound,
        SecretWishReserved.pipe(HttpApiSchema.status(HTTP_CONFLICT)),
      ],
      params: wishParams,
    })
      .annotate(RequiredPermission, "secret-wishes:delete")
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Deletes a Secret Wish the caller added, with the caller's own Reservation of it. 404 as for an edit; 409 while another Friend holds its Reservation.",
        })
      )
  )
  .middleware(Authenticated)
  .annotateMerge(
    OpenApi.annotations({
      description:
        "The signed-in User's own Wishlist and its Wishes, a Friend's Wishlist, the caller's Reservations of a Friend's Wishes, and the Secret Wishes the caller adds to a Friend's Wishlist. An id that is not the caller's live Wishlist or live Wish answers 404, whoever owns it; a Reservation's Wish is a Friend's instead. A Wish of the caller's own never carries a Reservation: the Owner does not see who reserved what. No endpoint the Owner calls returns or counts a Secret Wish of their Wishlists.",
    })
  ) {}

import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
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
  Wishlist,
  WishlistId,
  WishlistLimitReached,
  WishlistNotFound,
} from "#/wishlists/wishlist.ts";

const params = { id: WishlistId };

const notFound = WishlistNotFound.pipe(HttpApiSchema.status(404));

const wishParams = { id: WishId };

const wishNotFound = WishNotFound.pipe(HttpApiSchema.status(404));

/**
 * The caller's own Wishlist and its Wishes. `mine` answers `null` when they
 * have none. An id that is not the caller's live Wishlist, or live Wish,
 * answers 404, whoever owns it. A Wish here is an `OwnedWish`: the Owner's
 * endpoints never carry a Reservation.
 */
export class WishlistsApi extends HttpApiGroup.make("wishlists")
  .add(
    HttpApiEndpoint.get("mine", "/wishlists/mine", {
      success: Schema.NullOr(Wishlist),
    }).annotate(RequiredPermission, "wishlists:read")
  )
  .add(
    HttpApiEndpoint.post("create", "/wishlists", {
      error: WishlistLimitReached.pipe(HttpApiSchema.status(409)),
      payload: NewWishlist,
      success: Wishlist.pipe(HttpApiSchema.status(201)),
    }).annotate(RequiredPermission, "wishlists:create")
  )
  .add(
    HttpApiEndpoint.put("rename", "/wishlists/:id/name", {
      error: notFound,
      params,
      payload: Rename,
      success: Wishlist,
    }).annotate(RequiredPermission, "wishlists:update")
  )
  .add(
    HttpApiEndpoint.put("changeCurrency", "/wishlists/:id/currency", {
      error: notFound,
      params,
      payload: ChangeCurrency,
      success: Wishlist,
    }).annotate(RequiredPermission, "wishlists:update")
  )
  .add(
    HttpApiEndpoint.delete("delete", "/wishlists/:id", {
      error: notFound,
      params,
    }).annotate(RequiredPermission, "wishlists:delete")
  )
  .add(
    HttpApiEndpoint.get("wishes", "/wishlists/:id/wishes", {
      error: notFound,
      params,
      success: Schema.Array(OwnedWish),
    }).annotate(RequiredPermission, "wishes:read")
  )
  .add(
    HttpApiEndpoint.post("addWish", "/wishlists/:id/wishes", {
      error: notFound,
      params,
      payload: WishInput,
      success: OwnedWish.pipe(HttpApiSchema.status(201)),
    }).annotate(RequiredPermission, "wishes:create")
  )
  .add(
    HttpApiEndpoint.put("editWish", "/wishes/:id", {
      error: wishNotFound,
      params: wishParams,
      payload: WishInput,
      success: OwnedWish,
    }).annotate(RequiredPermission, "wishes:update")
  )
  .add(
    HttpApiEndpoint.delete("deleteWish", "/wishes/:id", {
      error: wishNotFound,
      params: wishParams,
    }).annotate(RequiredPermission, "wishes:delete")
  )
  .middleware(Authenticated) {}

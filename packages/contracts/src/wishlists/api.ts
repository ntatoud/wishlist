import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";

import { Authenticated } from "#/auth/authenticated.ts";
import { RequiredPermission } from "#/auth/permissions.ts";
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

/**
 * The caller's own Wishlist. `mine` answers `null` when they have none. An id
 * that is not the caller's live Wishlist answers 404, whoever owns it.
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
  .middleware(Authenticated) {}

import { useQueryClient } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { Effect } from "effect";

import { SubmitFailedError } from "@zenvie/form";

import { api } from "#/lib/api.ts";

/**
 * Called by the `onSuccess` of every mutation of a Wishlist, with its
 * context: `/` and `/wishlists/<id>` read the User's Wishlists again.
 */
export const refetchWishlists = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await client.invalidateQueries({ queryKey: api.wishlists.list.key() });
};

/**
 * Called by the `onSuccess` of every mutation of a Wish, with its context:
 * the Wishes of My Wishlist and its History are read again, since archiving
 * and restoring move a Wish from one to the other.
 */
export const refetchWishes = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await Promise.all([
    client.invalidateQueries({ queryKey: api.wishlists.wishes.key() }),
    client.invalidateQueries({ queryKey: api.wishlists.history.key() }),
  ]);
};

/**
 * The submit of a form that changes a Wishlist or a Wish: it sends `request`,
 * then `refetch` reads what changed again; any failure says `failed`.
 */
export const useSubmitChange = (
  refetch: (context: { readonly client: QueryClient }) => Promise<void>
) => {
  const client = useQueryClient();

  return async <A, E>(
    request: Effect.Effect<A, E>,
    failed: string
  ): Promise<A> =>
    await Effect.runPromise(
      request.pipe(
        Effect.tap(() =>
          Effect.promise(async () => {
            await refetch({ client });
          })
        ),
        Effect.mapError((cause) => new SubmitFailedError(failed, { cause }))
      )
    );
};

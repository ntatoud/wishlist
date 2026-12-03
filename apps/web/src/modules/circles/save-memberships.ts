import { useMutation } from "@tanstack/react-query";
import { Effect, Schema } from "effect";

import { FriendNotFound } from "@wishlist/contracts/friends/friend";

import { api } from "#/lib/api.ts";
import { refetchCirclesOnSettled } from "#/modules/circles/refetch-circles.ts";

const isFriendNotFound = Schema.is(FriendNotFound);

/** A Friend, by Handle, in a Circle, by id. */
interface Membership {
  readonly handle: string;
  readonly id: string;
}

/**
 * The save of a choice of ticked values, each naming a Membership through
 * `membership`. With `friendMayBeGone`, a Friend no longer a Friend counts as
 * taken out: they are out of every Circle already. A Circle's Friends sets it,
 * where each value is another Friend; a Friend's Circles does not, where a
 * Friend gone means the whole choice is.
 */
export const useSaveMemberships = (
  membership: (value: string) => Membership,
  { friendMayBeGone = false }: { readonly friendMayBeGone?: boolean } = {}
) => {
  // Saved or not, some may have changed: the counts and members are read again.
  const add = useMutation(
    api.circles.addFriend.mutationOptions(refetchCirclesOnSettled)
  );

  const remove = useMutation(
    api.circles.removeFriend.mutationOptions(refetchCirclesOnSettled)
  );

  const takeOut = async (params: Membership) => {
    await Effect.runPromise(
      Effect.tryPromise({
        catch: (error) => error,
        try: async () => {
          await remove.mutateAsync({ params });
        },
      }).pipe(
        Effect.catchIf(
          (error) => friendMayBeGone && isFriendNotFound(error),
          () => Effect.void
        )
      )
    );
  };

  /**
   * Adds the values ticked since `before` and takes out those unticked, all at
   * once, so only the ones of `wanted` hold. Rejects with the first failure.
   */
  return async (before: readonly string[], wanted: readonly string[]) => {
    const was = new Set(before);
    const want = new Set(wanted);

    await Promise.all([
      ...wanted.flatMap((value) =>
        was.has(value) ? [] : [add.mutateAsync({ params: membership(value) })]
      ),
      ...before.flatMap((value) =>
        want.has(value) ? [] : [takeOut(membership(value))]
      ),
    ]);
  };
};

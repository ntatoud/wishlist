import { useQueryClient } from "@tanstack/react-query";
import { Effect, Result } from "effect";

import { api } from "#/lib/api.ts";
import { refetchCircles } from "#/modules/circles/refetch-circles.ts";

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
  const client = useQueryClient();

  const takeOut = (params: Membership) =>
    api.circles.removeFriend
      .effect({ params })
      .pipe(
        Effect.catchTag("FriendNotFound", (gone) =>
          friendMayBeGone ? Effect.void : Effect.fail(gone)
        )
      );

  /**
   * Adds the values ticked since `before` and takes out those unticked, all at
   * once, so only the ones of `wanted` hold. Once every request is answered,
   * fails with the first failure.
   */
  return (before: readonly string[], wanted: readonly string[]) => {
    const was = new Set(before);
    const want = new Set(wanted);

    return Effect.all(
      [
        ...wanted.flatMap((value) =>
          was.has(value)
            ? []
            : [api.circles.addFriend.effect({ params: membership(value) })]
        ),
        ...before.flatMap((value) =>
          want.has(value) ? [] : [takeOut(membership(value))]
        ),
      ],
      { concurrency: "unbounded", mode: "result" }
    ).pipe(
      Effect.flatMap((results) => {
        const failed = results.find(Result.isFailure);

        return failed === undefined ? Effect.void : Effect.fail(failed.failure);
      }),
      // Saved or not, some may have changed: the counts and members are read again.
      Effect.ensuring(
        Effect.promise(async () => {
          await refetchCircles({ client });
        })
      )
    );
  };
};

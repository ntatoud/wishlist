import { useMutation } from "@tanstack/react-query";

import { api } from "#/lib/api.ts";
import { refetchCirclesOnSettled } from "#/modules/circles/refetch-circles.ts";

/** A Friend, by Handle, in a Circle, by id. */
interface Membership {
  readonly handle: string;
  readonly id: string;
}

/**
 * Saves a choice of ticked values, each naming a Membership through
 * `membership`: adds those ticked since `before`, then takes out those
 * unticked, so only the ones of `wanted` hold.
 */
export const useSaveMemberships = (
  membership: (value: string) => Membership
) => {
  // Saved or not, some may have changed: the counts and members are read again.
  const add = useMutation(
    api.circles.addFriend.mutationOptions(refetchCirclesOnSettled)
  );

  const remove = useMutation(
    api.circles.removeFriend.mutationOptions(refetchCirclesOnSettled)
  );

  return async (before: readonly string[], wanted: readonly string[]) => {
    const was = new Set(before);
    const want = new Set(wanted);

    await Promise.all([
      ...wanted.flatMap((value) =>
        was.has(value) ? [] : [add.mutateAsync({ params: membership(value) })]
      ),
      ...before.flatMap((value) =>
        want.has(value)
          ? []
          : [remove.mutateAsync({ params: membership(value) })]
      ),
    ]);
  };
};

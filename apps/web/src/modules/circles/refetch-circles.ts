import type { QueryClient } from "@tanstack/react-query";

import { api } from "#/lib/api.ts";

/**
 * Called by every mutation of a Circle once it settles, with its context: the
 * Circles, and the Friends in each, are read again.
 */
export const refetchCircles = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await client.invalidateQueries({ queryKey: api.circles.key() });
};

/**
 * The options of a mutation of a Circle that reads the Circles again once it
 * settles, whether it succeeded or not.
 */
export const refetchCirclesOnSettled = {
  // Only the context matters: the data, error, variables and result are
  // whatever the mutation's are.
  onSettled: async (
    ...[_data, _error, _variables, _result, context]: readonly [
      unknown,
      unknown,
      unknown,
      unknown,
      { readonly client: QueryClient },
    ]
  ) => {
    await refetchCircles(context);
  },
};

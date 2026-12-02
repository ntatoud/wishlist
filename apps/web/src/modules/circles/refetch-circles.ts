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

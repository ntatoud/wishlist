import type { QueryClient } from "@tanstack/react-query";

import { api } from "#/lib/api.ts";

/**
 * Called by every mutation of a Circle once it settles, with its context: the
 * Circles are read again.
 */
export const refetchCircles = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await client.invalidateQueries({ queryKey: api.circles.list.key() });
};

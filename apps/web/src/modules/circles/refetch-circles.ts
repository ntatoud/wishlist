import type { QueryClient } from "@tanstack/react-query";

import { api } from "#/lib/api.ts";

/**
 * Called by every change to a Circle once it settles: the Circles, and the
 * Friends in each, are read again.
 */
export const refetchCircles = async ({
  client,
}: {
  readonly client: QueryClient;
}): Promise<void> => {
  await client.invalidateQueries({ queryKey: api.circles.key() });
};


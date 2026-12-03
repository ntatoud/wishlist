import type { QueryClient } from "@tanstack/react-query";

import { toast } from "@wishlist/ui/toast";

interface Context {
  readonly client: QueryClient;
}

/**
 * The options of a mutation that removes something the server may already
 * have lost: removed, or already gone, `settle` runs, since either way it is
 * no more; any other error shows `failed`.
 */
export const removalOptions = <E>({
  isGone,
  settle,
  failed,
}: {
  readonly isGone: (error: E) => boolean;
  readonly settle: (context: Context) => Promise<void>;
  readonly failed: string;
}) => ({
  // Only the error and the context matter: the data, variables and result
  // are whatever the mutation's are.
  onError: async (
    ...[error, _variables, _result, context]: readonly [
      E,
      unknown,
      unknown,
      Context,
    ]
  ) => {
    if (isGone(error)) {
      await settle(context);

      return;
    }

    toast.error(failed);
  },
  onSuccess: async (
    ...[_data, _variables, _result, context]: readonly [
      unknown,
      unknown,
      unknown,
      Context,
    ]
  ) => {
    await settle(context);
  },
});

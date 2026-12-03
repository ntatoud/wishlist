import type { QueryClient } from "@tanstack/react-query";

import { toast } from "@wishlist/ui/toast";

interface Context {
  readonly client: QueryClient;
}

/**
 * The options of a mutation that runs `settle` once it succeeds, and shows
 * `failed` when it fails. An error `isGone` accepts settles too: removing
 * what the server already lost leaves it gone either way.
 */
export const settleOptions = <E>({
  failed,
  settle,
  isGone = () => false,
}: {
  readonly failed: string;
  readonly settle: (context: Context) => Promise<void>;
  readonly isGone?: (error: E) => boolean;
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

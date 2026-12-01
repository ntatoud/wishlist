export interface WebHandler {
  readonly handler: (request: Request) => Promise<Response>;
  readonly dispose: () => Promise<void>;
}

/**
 * The Web handler that `make` builds, built on its first request, and built
 * again on the next one when its build failed:
 * `lazyWebHandler(() => HttpRouter.toWebHandler(...))`.
 *
 * `toWebHandler` builds its layer at once, and keeps a failed build for good.
 * On a host, one Postgres connection that timed out (a Neon compute waking up)
 * would fail every request of the process until the host recycles it. In a
 * test file of several describe blocks, every PGlite database would boot
 * together, and its first test would wait for all of them. A failed build
 * rejects; a request it serves always resolves.
 */
export const lazyWebHandler = (make: () => WebHandler): WebHandler => {
  let built: WebHandler | undefined;

  return {
    dispose: async () => {
      await built?.dispose();
    },
    handler: async (request) => {
      built ??= make();
      const current = built;

      try {
        return await current.handler(request);
      } catch (error) {
        if (built === current) {
          built = undefined;
          await current.dispose();
        }

        throw error;
      }
    },
  };
};

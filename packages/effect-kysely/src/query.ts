import { Effect } from "effect";

/**
 * `query`, with its errors as defects: for a `SqlSchema` query whose
 * `SqlError`, or row that does not decode, no endpoint declares. Wrap a query
 * where it is defined, so its callers never `orDie` it.
 */
export const dying =
  <I, A, E, R>(query: (request: I) => Effect.Effect<A, E, R>) =>
  (request: I): Effect.Effect<A, never, R> =>
    query(request).pipe(Effect.orDie);

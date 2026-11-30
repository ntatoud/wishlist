/**
 * Whether the router renders the 404 page (`NotFoundPage`, its
 * `defaultNotFoundComponent`) for `matches`: no route matched the URL, and it
 * flags the match it renders the page in. `_notFound` is the router's own
 * field, read here alone. A route that throws `notFound()` titles its own
 * page.
 */
export const rendersNotFoundPage = (
  matches: readonly { readonly _notFound?: boolean }[]
): boolean => matches.some((match) => match._notFound === true);

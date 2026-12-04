import { Schema } from "effect";

/**
 * How a waking page ended (`apps/web/src/modules/pwa/waking-document.ts`):
 * `ready`, told by the service worker that its page answered; `timed-out`,
 * reloaded after 20 seconds without hearing it; `no-worker`, shown with no
 * worker to ask; `worker-failed`, sent by the service worker when its handling
 * of a navigation threw, before it fetched the page as is. Only `ready` is the
 * flow working.
 */
export const WakingOutcome = Schema.Literals([
  "ready",
  "timed-out",
  "no-worker",
  "worker-failed",
]);

// Long enough for an error's message; a longer one is not a browser's.
const DETAIL_MAX_LENGTH = 200;

/** The most a waking page waits before it reloads anyway, with some slack. */
const WAITED_MS_MAX = 60_000;

/**
 * What a waking page reports as it reloads: how it ended, and how long it
 * waited since it showed. The service worker adds what it caught as `detail`.
 */
export const WakingReport = Schema.Struct({
  detail: Schema.optional(
    Schema.String.check(Schema.isMaxLength(DETAIL_MAX_LENGTH))
  ),
  outcome: WakingOutcome,
  waitedMs: Schema.Int.check(
    Schema.isGreaterThanOrEqualTo(0),
    Schema.isLessThanOrEqualTo(WAITED_MS_MAX)
  ),
});

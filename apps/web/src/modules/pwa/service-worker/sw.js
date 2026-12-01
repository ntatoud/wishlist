// The service worker, served as written at /sw.js (`src/routes/sw[.]js.ts`)
// and type-checked against the WebWorker lib by the tsconfig beside it. It
// keeps the build's files at hand and says when the network is gone; it never
// caches a page or an /api response, which hold a User's data.

if (!(self instanceof ServiceWorkerGlobalScope)) {
  throw new TypeError("sw.js runs as a service worker only.");
}

/** @type {ServiceWorkerGlobalScope} */
const worker = self;

// Bump to drop every cache this worker made.
const VERSION = "1";
const ASSETS_CACHE = `wishlist-assets-${VERSION}`;
const OFFLINE_CACHE = `wishlist-offline-${VERSION}`;
const OFFLINE_URL = "/offline";

// Each build adds its own hashed files: keep the latest ones only.
const MAX_ASSETS = 200;

worker.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(OFFLINE_CACHE);
      await cache.add(new Request(OFFLINE_URL, { cache: "reload" }));
      await worker.skipWaiting();
    })()
  );
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const kept = new Set([ASSETS_CACHE, OFFLINE_CACHE]);
      const names = await caches.keys();
      const stale = names.filter((name) => !kept.has(name));
      await Promise.all(stale.map(async (name) => await caches.delete(name)));
      await worker.registration.navigationPreload.enable();
      await worker.clients.claim();
    })()
  );
});

/**
 * The response navigation preload started for a page, if it did: the lib types
 * `preloadResponse` as `Promise<any>`.
 *
 * @param {Promise<unknown>} preload The `preloadResponse` of the navigation.
 */
const preloadedPage = async (preload) => {
  const response = await preload;

  return response instanceof Response ? response : undefined;
};

/**
 * The page from the network, or the offline page when there is none.
 *
 * @param {FetchEvent} event The navigation.
 */
const navigate = async (event) => {
  try {
    const preloaded = await preloadedPage(event.preloadResponse);

    return preloaded ?? (await fetch(event.request));
  } catch {
    const offline = await caches.match(OFFLINE_URL, {
      cacheName: OFFLINE_CACHE,
    });

    return offline ?? Response.error();
  }
};

/**
 * Drops the oldest files past `MAX_ASSETS`: the keys keep insertion order.
 *
 * @param {Cache} cache The cache of the build's files.
 */
const trimAssets = async (cache) => {
  const keys = await cache.keys();
  await Promise.all(
    keys.slice(0, -MAX_ASSETS).map(async (key) => await cache.delete(key))
  );
};

/**
 * A file of the build, from the cache first: its name holds its hash, so it
 * never changes.
 *
 * @param {FetchEvent} event The request for the file.
 */
const asset = async (event) => {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(event.request);

  if (cached !== undefined) {
    return cached;
  }

  const response = await fetch(event.request);

  if (response.ok) {
    event.waitUntil(
      (async () => {
        await cache.put(event.request, response.clone());
        await trimAssets(cache);
      })()
    );
  }

  return response;
};

worker.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== worker.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(navigate(event));
  } else if (url.pathname.startsWith("/assets/")) {
    event.respondWith(asset(event));
  }
});

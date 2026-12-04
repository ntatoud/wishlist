import { m } from "@wishlist/i18n/messages";
import { getLocale } from "@wishlist/i18n/runtime";

import { BACKGROUND_COLOR } from "#/modules/pwa/web-app-manifest.ts";

/** What this page asks the service worker (`service-worker/sw.js`), and the answer it waits for. */
const WAIT_PAGE_MESSAGE = "wait-page";
const PAGE_READY_MESSAGE = "page-ready";

/** Where it reports how it ended (`@wishlist/contracts/system/waking-report`), as it reloads. */
const WAKING_REPORTS_URL = "/api/waking-reports";

/**
 * The page the service worker shows while a navigation is slow to answer, as on
 * a cold start, when the database wakes up. Cached once, like the offline page,
 * so it holds everything it needs. It asks the worker to tell it when the page
 * it stands in for has answered, then reloads to show it; without a worker, or
 * after 20 seconds, it reloads anyway. Either way it reports how it ended, so a
 * worker that failed it shows in the server's logs as a warning.
 */
export const wakingDocument = (): string => `<!doctype html>
<html lang="${getLocale()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${m.common_app_name()}</title>
<style>
:root { color-scheme: light dark; font-family: system-ui, sans-serif; }
body { margin: 0; min-height: 100dvh; display: grid; place-content: center; justify-items: center; gap: 0.75rem; padding: 1.5rem; text-align: center; background: light-dark(${BACKGROUND_COLOR.light}, ${BACKGROUND_COLOR.dark}); }
svg { width: 5rem; height: 5rem; margin-bottom: 0.75rem; animation: bob 1.6s ease-in-out infinite; }
.bow { transform-box: fill-box; transform-origin: 50% 100%; animation: wiggle 1.6s ease-in-out infinite; }
h1 { margin: 0; font-size: 1.25rem; }
p { margin: 0; max-width: 24rem; opacity: 0.7; }
.dots { display: flex; gap: 0.375rem; margin-top: 0.5rem; }
.dots span { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: #213bdb; animation: blink 1.2s ease-in-out infinite; }
.dots span:nth-child(2) { animation-delay: 0.2s; }
.dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bob { 50% { transform: translateY(-6px); } }
@keyframes wiggle { 25% { transform: rotate(-8deg); } 75% { transform: rotate(8deg); } }
@keyframes blink { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { svg, .bow { animation: none; } .dots span { animation-duration: 2.4s; } }
</style>
</head>
<body>
<svg aria-hidden="true" viewBox="0 0 64 64">
<defs><clipPath id="box"><rect x="16" y="24" width="32" height="26" rx="4"/></clipPath></defs>
<rect fill="#213bdb" width="64" height="64" rx="14"/>
<g transform="translate(0 -1.5)">
<rect fill="#fbfaf6" x="16" y="24" width="32" height="26" rx="4"/>
<path stroke="#213bdb" clip-path="url(#box)" d="M10 30.5H42L22 43.5H54" fill="none" stroke-width="5" stroke-linejoin="round"/>
<g transform="translate(32 24)"><g class="bow" fill="#f3ba25">
<path d="M0 0C-5.5 0-11-3-9.8-7.2C-8.6-11.2-2.5-9.5 0 0Z"/>
<path d="M0 0C5.5 0 11-3 9.8-7.2C8.6-11.2 2.5-9.5 0 0Z"/>
<circle r="3.2"/>
</g></g>
</g>
</svg>
<h1 role="status">${m.app_waking_title()}</h1>
<p>${m.app_waking_description()}</p>
<div class="dots" aria-hidden="true"><span></span><span></span><span></span></div>
<script>
const startedAt = performance.now();
const worker = navigator.serviceWorker && navigator.serviceWorker.controller;
const reload = (outcome) => {
  const report = { outcome, waitedMs: Math.round(performance.now() - startedAt) };
  navigator.sendBeacon("${WAKING_REPORTS_URL}", new Blob([JSON.stringify(report)], { type: "application/json" }));
  location.reload();
};
if (worker) {
  navigator.serviceWorker.onmessage = (event) => {
    if (event.data === "${PAGE_READY_MESSAGE}") reload("ready");
  };
  worker.postMessage("${WAIT_PAGE_MESSAGE}");
  setTimeout(() => reload("timed-out"), 20000);
} else {
  setTimeout(() => reload("no-worker"), 3000);
}
</script>
</body>
</html>
`;

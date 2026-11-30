# Getting details from a Wish's link

Research for issue #64. Question: when an Owner pastes a link, how does the server fill in the Wish's title, image and price? Checked 2026-11-30.

## Recommendation

- Fetch on the server, once, when the Owner pastes or saves the link, and return a **suggestion** (title, image URL, price, currency) that the form prefills. The Owner can always edit or clear it. Nothing is required to come back.
- Read order per field: schema.org `Product` JSON-LD, then Open Graph (`og:title`, `og:image`, `product:price:*`), then Twitter card (`twitter:title`, `twitter:image`), then `<title>`. JSON-LD first because it is the only source with a structured price; OG is the only source almost every page has.
- Library: **open-graph-scraper** (OGS) for parsing, with our own guarded network call (see SSRF). A small in-house extractor on `cheerio` or `htmlparser2` is about 100 lines and gives full control of JSON-LD `offers` handling. Both are viable; the implementation ticket decides.
- SSRF guard: our own resolve-then-connect-to-the-validated-IP, manual redirects (each hop re-validated), http/https only, ports 80/443 only, public IPs only. Details below.
- Limits: 5 s total timeout, 3 redirects, 1 MB of HTML read (stop reading after that), `text/html` only, one request per link, no retries.
- Image: **hotlink the URL** (store the URL, as V1 decided) and render it with `referrerpolicy="no-referrer"`. Do not copy it in V1. Accept only `https` image URLs; never fetch the image server side.
- Failure is normal: Amazon.fr, Fnac, Decathlon and Etsy block our server-side fetch (403/503 bot walls). The fallback is a plain form: the link is kept, the Owner types title and price, no image. Say so in the UI ("We could not read this page") rather than failing the save.

## What retailer pages expose

Tested with `curl` from a developer machine on 2026-11-30, with a neutral bot User-Agent and with a desktop Chrome User-Agent. Results were identical for both. Slackbot, Twitterbot and facebookexternalhit UAs gave the same walls, so impersonating link-preview bots does not help, and we should not try.

| Site | Result | What the page exposes |
| --- | --- | --- |
| IKEA.fr | 200, about 1.2 MB HTML | OG: `og:title`, `og:image`, `og:type=product`, `og:description`. JSON-LD `Product` with `name`, `image[]` (ImageObject), `offers.price` = "499" and `priceCurrency` = "EUR". It also nests a `priceSpecification` with a member-only price ("399", IKEA Family, with validFrom/validThrough): take the top-level `offers.price`, never `priceSpecification`. `og:title` appears twice (a `name=` and a `property=` tag, one with " - IKEA" appended). |
| Amazon.fr | 503 "robot" page (3.8 KB) on `/dp/...` | Nothing usable. |
| Fnac | 403 (about 65 KB challenge page) | Nothing usable. |
| Decathlon | 403, Cloudflare "Just a moment..." | Nothing usable. |
| Etsy | 403, DataDome challenge (needs JS) | Nothing usable. |
| Cdiscount | Home page 200 with OG tags; product page not checked (no reliable product URL found) | Unknown for product pages. |

Caveats: one IP, one day. Blocking depends on IP reputation, and a datacenter IP (where the server will run) is usually treated worse than a home IP, so expect equal or worse. Bot protection changes without notice; the design must not depend on any one site working. Only IKEA is confirmed to work. Treat Cdiscount as unknown until tested from the real server.

Do not work around the walls (headless browsers, proxies, spoofed crawler UAs, scraping APIs): it is against those sites' terms, costly, and fragile. A hosted unfurl API is the only legitimate escape hatch if coverage matters later; out of scope for V1.

## Sources of metadata

- **Open Graph** (https://ogp.me/): `og:title`, `og:type`, `og:image`, `og:url` are the four required properties; a repeated tag means multiple values and the first wins on conflict; `og:image:secure_url`, `width`, `height`, `alt` exist. The protocol defines **no price** field. `product:price:amount` and `product:price:currency` are a Meta extension some shops use, not part of ogp.me.
- **Twitter cards**: `twitter:title`, `twitter:image` as a fallback when OG is absent. Cheap to read, rarely adds coverage beyond OG.
- **schema.org Product/Offer** (https://schema.org/Offer): `price` is Number or Text, with "." as decimal point and no thousands separator; `priceCurrency` is ISO 4217; `offers` may be one Offer, an array, or an `AggregateOffer` (`lowPrice`, `highPrice`); `priceSpecification` carries variants (member price, unit price). JSON-LD sits in `<script type="application/ld+json">`; the payload can be an object, an array, or have an `@graph`, and `@type` can be a string or an array. Parse each block defensively and ignore blocks that fail to parse.
- **Price to minor units**: parse the decimal string and convert with integer math (`"499"` becomes 49900, `"19.99"` becomes 1999), never float multiplication. If the page currency differs from the Wishlist's currency, do not prefill the price (the app stores minor units with the currency on the Wishlist). Reject non-finite or negative values.
- **Title cleanup**: trim, collapse whitespace, strip a trailing " - <site name>" suffix when `og:site_name` matches, cap at the Wish title limit. The parser decodes HTML entities.

## SSRF and other risks

OWASP's SSRF cheat sheet (https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) prefers allow-lists but, for arbitrary user URLs, falls back to layered controls. A wishlist link is the arbitrary-URL case. Required controls, from that page unless noted:

1. Allow only `http:` and `https:`. Reject userinfo in the URL.
2. Allow only ports 80 and 443 (our choice; the cheat sheet gives no port guidance).
3. Resolve the hostname ourselves, check **every** A/AAAA record, and reject if any is non-public: loopback (`127.0.0.0/8`, `::1`), RFC1918, link-local (`169.254.0.0/16`, which includes the cloud metadata address `169.254.169.254`, and `fe80::/10`), unique-local `fc00::/7`, multicast, `0.0.0.0/8`, and NAT64. Normalize IPv4-mapped IPv6 (`::ffff:a.b.c.d`) to IPv4 before comparing. Parse with a library (`ipaddr.js`), not regexes.
4. **Connect to the validated IP**, not the hostname, to defeat DNS rebinding (resolve, check, then a second lookup returns 127.0.0.1). In Node, do the check inside the socket's `lookup` hook (undici `Agent({ connect: { lookup } })`) or use `request-filtering-agent` (MIT, Node >=20, depends on `ipaddr.js`), which validates at connect time. Keep the original hostname for `Host`, SNI and certificate validation.
5. **Disable automatic redirects** and follow them by hand (max 3), re-running steps 1 to 4 on each `Location`. A validated public URL that 302s to `http://localhost/` is the classic bypass.
6. Egress filtering at the network layer if the host allows it (defense in depth; not available in every deployment).

Other risks specific to this feature:

- **Resource exhaustion**: slow responses, huge bodies, compression bombs. Use a total deadline (not just a connect timeout), a byte cap applied to the decompressed stream, a content-type check, and abort the request when the cap is hit.
- **Abuse as an open proxy or port scanner**: require a signed-in User with a Permission (the ADR 0003 pattern), rate-limit per User, return only the fixed fields (never the raw body or upstream error text), and return one generic failure so timing and messages do not reveal internal topology.
- **Stored XSS and injection**: title, image URL and price come from an attacker-controlled page. Render as text (React escapes), validate the image URL is `https:` before storing, and never place it in a `style` or `href` unvalidated.
- **Privacy**: hotlinking leaks the viewer's IP and a Referer to the retailer's CDN; `referrerpolicy="no-referrer"` removes the Referer but not the IP. Tracking parameters (utm, affiliate) in the pasted URL are stored as the Owner pasted them.
- **Outbound identity**: send an honest User-Agent naming the app, `Accept: text/html`, `Accept-Language: fr-FR,fr;q=0.9`, and no cookies.

## Timeouts and size limits

No primary source prescribes numbers; these are proposals. The fetch is user-triggered and blocks a form, so keep it short:

- Total deadline 5 s (DNS, connect, TLS and body); connect 2 s.
- Max 3 redirects.
- Read at most 1 MB of the body, then stop. OG tags and JSON-LD are normally early, but IKEA's page is 1.2 MB, so JSON-LD may sit past 1 MB on heavy pages. Raise to 2 MB if tests on real pages show truncation.
- Accept `text/html` and `application/xhtml+xml` only.
- Run in an Effect with a timeout and interrupt the request on expiry. No retry.
- Optionally cache the result per URL for a short time to absorb repeat pastes.

## Hotlinking vs copying the image

- **Hotlink (recommended for V1)**: store the URL. No storage, no copyright question, no server-side image fetch (a second SSRF surface), no image decoding. Costs: the image can vanish or change when the retailer rotates CDN URLs, some CDNs refuse cross-site requests (use `no-referrer` and show a placeholder on error), and the viewer's browser contacts the retailer. Reject `http:` image URLs (mixed content) or upgrade them to `https:`.
- **Copy**: stable and private, but needs object storage, a size and type cap, image re-encoding, takedown handling, and a second guarded fetch. V1 already stores a URL only, which matches the hotlink choice; revisit if broken images become common.
- Resolve a relative `og:image` against the final page URL. Prefer the first `og:image`.

## Libraries for Node (npm registry, 2026-11-30)

| Library | Fit |
| --- | --- |
| `open-graph-scraper` 6.13.0 (MIT, Node >=20, uses `undici` and `cheerio`) | Parses OG, Twitter and other meta with fallbacks, JSON-LD through `jsonLDOptions`, and accepts an `html` option so we can supply our own guarded fetch. Its README says requests are limited to public HTTP(S) destinations and redirect targets are checked, but it documents no DNS-rebinding protection or byte cap (its README lists a `timeout` only), so keep our own guard. It does not map JSON-LD `offers` to a price for us. |
| `metascraper` 5.58.11 (MIT, Node >=22) | Rules-bundle design; does not fetch (you pass `html`). The README lists title and image bundles but no price bundle. Heavier than needed. |
| `unfurl.js` 6.4.0 (ISC) | Last published 2024-02, on `node-fetch` 2. Stale; skip. |
| `html-metadata-parser` 2.0.4 | Last published 2022, on `axios` 0.24. Skip. |
| `cheerio` 1.2.0 / `htmlparser2` 12.0.0 | Basis for an in-house extractor: read `<meta>`, parse JSON-LD. Exact control of price and currency selection. |
| `request-filtering-agent` 3.3.1 (MIT) | SSRF-safe agent validating the resolved IP at connect time, with `ipaddr.js` 2.5.0 for classification. It targets Node `http.Agent`, so check it fits the HTTP client we use. |

Suggested shape, consistent with `apps/server/AGENTS.md`: a module with its own service doing the guarded fetch and extraction, one authenticated endpoint with a Permission, response schema in `packages/contracts`, tests through the endpoint against a local test server (including one that a redirect to `127.0.0.1` is refused). Any new setting goes in `src/env.ts`.

## Open points for the implementation ticket

- OGS or an in-house extractor (price handling decides).
- Whether Effect's `HttpClient` allows a custom `lookup` or dispatcher, or the fetch must use `undici` directly.
- Re-test Cdiscount product pages and Amazon, Fnac, Decathlon and Etsy from the real server IP before promising coverage in the UI copy.

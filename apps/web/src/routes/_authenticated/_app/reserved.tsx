import { createFileRoute } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { api } from "#/lib/api.ts";
import { prefetchInBrowser } from "#/lib/prefetch-in-browser.ts";
import { pageTitle } from "#/modules/app/page-title.ts";
import { ReservedPage } from "#/modules/reserved/reserved-page.tsx";

export const Route = createFileRoute("/_authenticated/_app/reserved")({
  component: ReservedPage,
  loader: ({ context }) => {
    prefetchInBrowser(
      context.queryClient,
      api.wishlists.reserved.queryOptions()
    );
  },
  head: () => ({ meta: [{ title: pageTitle(m.reserved_title()) }] }),
});

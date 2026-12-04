import { createFileRoute } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { api } from "#/lib/api.ts";
import { prefetchInBrowser } from "#/lib/prefetch-in-browser.ts";
import { pageTitle } from "#/modules/app/page-title.ts";
import { CirclesPage } from "#/modules/circles/circles-page.tsx";

export const Route = createFileRoute("/_authenticated/_app/friends/circles")({
  component: CirclesPage,
  loader: ({ context }) => {
    prefetchInBrowser(context.queryClient, api.circles.list.queryOptions());
  },
  head: () => ({ meta: [{ title: pageTitle(m.circles_title()) }] }),
});

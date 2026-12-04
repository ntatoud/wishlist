import { createFileRoute } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { api } from "#/lib/api.ts";
import { prefetchInBrowser } from "#/lib/prefetch-in-browser.ts";
import { pageTitle } from "#/modules/app/page-title.ts";
import { NotificationsPage } from "#/modules/notifications/notifications-page.tsx";

export const Route = createFileRoute("/_authenticated/_app/notifications")({
  component: NotificationsPage,
  loader: ({ context }) => {
    prefetchInBrowser(
      context.queryClient,
      api.notifications.list.queryOptions()
    );
  },
  head: () => ({ meta: [{ title: pageTitle(m.notifications_title()) }] }),
});

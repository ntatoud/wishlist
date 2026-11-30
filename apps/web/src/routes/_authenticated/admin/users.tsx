import { createFileRoute } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";

import { UsersPage } from "#/modules/admin/users-page.tsx";
import { pageTitle } from "#/modules/app/page-title.ts";

export const Route = createFileRoute("/_authenticated/admin/users")({
  component: UsersPage,
  head: () => ({
    meta: [{ title: pageTitle(m.admin_users_title(), m.app_admin()) }],
  }),
  staticData: { requiredPermission: "users:list" },
});

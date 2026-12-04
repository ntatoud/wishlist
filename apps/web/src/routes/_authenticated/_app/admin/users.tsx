import { createFileRoute } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { adminPageTitle } from "#/modules/admin/admin-page-title.ts";
import { UsersPage } from "#/modules/admin/users-page.tsx";

export const Route = createFileRoute("/_authenticated/_app/admin/users")({
  component: UsersPage,
  head: ({ match }) => ({
    meta: [{ title: adminPageTitle(match.context, m.admin_users_title()) }],
  }),
  staticData: { requiredPermission: "users:list" },
});

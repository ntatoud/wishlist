import { createFileRoute } from "@tanstack/react-router";

import { UsersPage } from "#/modules/admin/users-page.tsx";

export const Route = createFileRoute("/_authenticated/admin/users")({
  component: UsersPage,
  staticData: { requiredPermission: "users:list" },
});

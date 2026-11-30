import { createFileRoute } from "@tanstack/react-router";

import { AccountPage } from "#/modules/account/account-page.tsx";
import { useAdminPermission } from "#/modules/admin/use-admin-permission.ts";

const Account = () => {
  const { currentUser } = Route.useRouteContext();
  const adminPermission = useAdminPermission();

  return <AccountPage adminPermission={adminPermission} user={currentUser} />;
};

export const Route = createFileRoute("/_authenticated/account")({
  component: Account,
});

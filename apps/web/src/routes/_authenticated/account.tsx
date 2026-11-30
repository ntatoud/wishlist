import { createFileRoute } from "@tanstack/react-router";

import { AccountPage } from "#/modules/account/account-page.tsx";
import { useMayOpenAdmin } from "#/modules/admin/use-may-open-admin.ts";

const Account = () => {
  const { currentUser } = Route.useRouteContext();
  const mayOpenAdmin = useMayOpenAdmin(currentUser);

  return <AccountPage mayOpenAdmin={mayOpenAdmin} user={currentUser} />;
};

export const Route = createFileRoute("/_authenticated/account")({
  component: Account,
});

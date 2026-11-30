import { createFileRoute } from "@tanstack/react-router";

import { AccountPage } from "#/modules/account/account-page.tsx";

const Account = () => {
  const { currentUser } = Route.useRouteContext();

  return <AccountPage user={currentUser} />;
};

export const Route = createFileRoute("/_authenticated/account")({
  component: Account,
});

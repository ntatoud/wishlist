import { createFileRoute } from "@tanstack/react-router";

import { AccountStub } from "#/modules/prototype-layout/stub-pages.tsx";

// PROTOTYPE
const Account = () => {
  const { currentUser } = Route.useRouteContext();
  return <AccountStub name={currentUser.displayName} />;
};

export const Route = createFileRoute("/_authenticated/account")({
  component: Account,
});

import { createFileRoute } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { AccountPage } from "#/modules/account/account-page.tsx";
import { pageTitle } from "#/modules/app/page-title.ts";

const Account = () => {
  const { currentUser } = Route.useRouteContext();

  return <AccountPage user={currentUser} />;
};

export const Route = createFileRoute("/_authenticated/_app/account")({
  component: Account,
  head: () => ({ meta: [{ title: pageTitle(m.account_title()) }] }),
});

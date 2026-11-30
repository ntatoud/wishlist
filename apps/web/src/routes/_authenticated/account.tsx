import { createFileRoute } from "@tanstack/react-router";

import { AccountPage } from "#/modules/prototype-pages/other-pages.tsx";

// PROTOTYPE
const Page = () => <AccountPage name={Route.useRouteContext().currentUser.displayName} />;

export const Route = createFileRoute("/_authenticated/account")({ component: Page });

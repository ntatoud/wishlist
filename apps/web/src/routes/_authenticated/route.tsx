import { createFileRoute, Outlet } from "@tanstack/react-router";

import { assertSignedIn } from "#/modules/auth/guard.ts";
import { AppChrome } from "#/modules/prototype-pages/app-chrome.tsx";

// PROTOTYPE: the decided chrome around every signed-in page.
const Layout = () => {
  const { currentUser } = Route.useRouteContext();
  return (
    <AppChrome name={currentUser.displayName}>
      <Outlet />
    </AppChrome>
  );
};

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: ({ context, location }) => {
    const { currentUser } = context;
    assertSignedIn(currentUser, location.href);
    return { currentUser };
  },
  component: Layout,
});

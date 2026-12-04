import { createFileRoute, Outlet } from "@tanstack/react-router";

import { AppLayout } from "#/modules/app/app-layout.tsx";

const Layout = () => {
  const { currentUser } = Route.useRouteContext();

  return (
    <AppLayout user={currentUser}>
      <Outlet />
    </AppLayout>
  );
};

/** The signed-in pages inside the app's layout: its top bar and tabs. */
export const Route = createFileRoute("/_authenticated/_app")({
  component: Layout,
});

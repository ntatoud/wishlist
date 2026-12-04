import { createFileRoute, redirect } from "@tanstack/react-router";

/** `/admin` itself is no page: it leads to Users, which guards itself. */
export const Route = createFileRoute("/_authenticated/_app/admin/")({
  beforeLoad: () => {
    redirect({ throw: true, to: "/admin/users" });
  },
});

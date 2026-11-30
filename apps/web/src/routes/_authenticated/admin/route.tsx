import { createFileRoute, Outlet } from "@tanstack/react-router";

import { mayOpenAdminPage } from "#/modules/admin/admin-pages.ts";
import { answerForbidden } from "#/modules/admin/answer-forbidden.ts";
import { ForbiddenPage } from "#/modules/admin/forbidden-page.tsx";

/** What the Admin area's layout gives its pages, and renders by. */
interface AdminAreaContext {
  /** The User lacks the Permission of the page: it renders as Forbidden. */
  readonly forbidden: boolean;
}

const Layout = () => {
  const { forbidden } = Route.useRouteContext();

  return forbidden ? <ForbiddenPage /> : <Outlet />;
};

/**
 * The Admin area. Each page declares its Permission in `staticData`; a User
 * lacking it gets the Forbidden page in place, at the same URL, with a 403
 * on the server render (ADR 0003).
 */
export const Route = createFileRoute("/_authenticated/admin")({
  // Typed: `matches` holds this route, whose context it returns.
  beforeLoad: ({ context, matches }): AdminAreaContext => {
    const forbidden = !mayOpenAdminPage(context.currentUser, matches);

    if (forbidden) {
      answerForbidden();
    }

    return { forbidden };
  },
  component: Layout,
});

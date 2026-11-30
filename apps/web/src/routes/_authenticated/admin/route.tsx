import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";

import { adminAccess } from "#/modules/admin/admin-pages.ts";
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
    const access = adminAccess(context.currentUser, matches);

    // `/admin` itself is no page: nothing to guard, nothing to show.
    if (access === "notFound") {
      notFound({ throw: true });
    }

    const forbidden = access === "forbidden";

    if (forbidden) {
      answerForbidden();
    }

    return { forbidden };
  },
  component: Layout,
});

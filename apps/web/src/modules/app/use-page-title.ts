import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { headTitle, pageTitle } from "#/modules/app/page-title.ts";

/**
 * Titles the tab with data the page reads in the browser, once it arrives.
 * Until `title` is defined the tab keeps the title of the route's `head`; a
 * title the server can build goes there instead, where link previews read it.
 */
export const usePageTitle = (
  title: string | undefined,
  ...parents: readonly string[]
) => {
  const router = useRouter();
  const text = title === undefined ? undefined : pageTitle(title, ...parents);

  useEffect(() => {
    if (text !== undefined) {
      document.title = text;
    }

    // Writing `document.title` changes the `<title>` the router renders behind
    // its back: when the next page's `head` title is the same string, the
    // router leaves it as is, and the tab would keep `text`. Put it back.
    return () => {
      const routeTitle = headTitle(router.state.matches);

      if (routeTitle !== undefined) {
        document.title = routeTitle;
      }
    };
  }, [router, text]);
};

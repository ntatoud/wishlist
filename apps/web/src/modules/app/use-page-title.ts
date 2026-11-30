import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { pageTitle } from "#/modules/app/page-title.ts";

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
      const { matches } = router.state;

      for (let index = matches.length - 1; index >= 0; index -= 1) {
        const headTitle = matches[index]?.meta?.find(
          (meta) => meta?.title !== undefined
        )?.title;

        if (headTitle !== undefined) {
          document.title = headTitle;

          return;
        }
      }
    };
  }, [router, text]);
};

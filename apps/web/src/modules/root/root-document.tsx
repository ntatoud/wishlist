import { TanStackDevtools } from "@tanstack/react-devtools";
import { HeadContent, Scripts, useRouteContext } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import type { ReactNode } from "react";

import { getLocale } from "@wishlist/i18n/runtime";
import { Toaster } from "@wishlist/ui/toast";

import { Snowfall } from "#/modules/easter-egg/christmas/snowfall.tsx";
import { PreferencesProvider } from "#/modules/preferences/preferences-provider.tsx";
import { ThemeColor } from "#/modules/pwa/theme-color.tsx";
import { requestCookie } from "#/modules/root/request-cookie.ts";

/**
 * The HTML document every route renders in, in the Language of the request,
 * with the devtools. The Christmas theme's Feature flag marks `<html>`, which
 * `@wishlist/brand/theme.css` colors, and lets it snow.
 */
export const RootDocument = ({ children }: { children: ReactNode }) => {
  // Undefined when the root's `beforeLoad` failed: the page renders without.
  const featureFlags = useRouteContext({
    from: "__root__",
    select: (context) => context.featureFlags,
  });

  return (
    // The Color scheme's script sets `data-color-scheme` on `<html>` before hydration.
    <html
      data-christmas-theme={featureFlags?.["christmas-theme"] ? "" : undefined}
      lang={getLocale()}
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body>
        <PreferencesProvider cookie={requestCookie()}>
          <ThemeColor />
          {featureFlags?.["christmas-theme"] ? (
            <Snowfall>{children}</Snowfall>
          ) : (
            children
          )}
          <Toaster />
        </PreferencesProvider>
        <TanStackDevtools
          config={{ position: "bottom-right" }}
          plugins={[
            {
              name: "TanStack Router",
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
};

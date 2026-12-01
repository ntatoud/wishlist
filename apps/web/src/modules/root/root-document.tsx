import { TanStackDevtools } from "@tanstack/react-devtools";
import { HeadContent, Scripts } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import type { ReactNode } from "react";

import { getLocale } from "@wishlist/i18n/runtime";
import { Toaster } from "@wishlist/ui/toast";

import { PreferencesProvider } from "#/modules/preferences/preferences-provider.tsx";
import { BACKGROUND_COLOR } from "#/modules/pwa/web-app-manifest.ts";

/** The HTML document every route renders in, in the Language of the request, with the devtools. */
export const RootDocument = ({ children }: { children: ReactNode }) => (
  <html lang={getLocale()}>
    <head>
      <HeadContent />
      {/* Here, not in the root route's `head`: it keeps one meta per name. */}
      <meta
        content={BACKGROUND_COLOR.light}
        media="(prefers-color-scheme: light)"
        name="theme-color"
      />
      <meta
        content={BACKGROUND_COLOR.dark}
        media="(prefers-color-scheme: dark)"
        name="theme-color"
      />
    </head>
    <body>
      <PreferencesProvider>
        {children}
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

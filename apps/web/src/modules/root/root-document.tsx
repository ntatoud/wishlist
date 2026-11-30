import { TanStackDevtools } from "@tanstack/react-devtools";
import { HeadContent, Scripts } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import type { ReactNode } from "react";

import { getLocale } from "@wishlist/i18n/runtime";
import { Toaster } from "@wishlist/ui/toast";

import { PreferencesProvider } from "#/modules/preferences/preferences-provider.tsx";

/** The HTML document every route renders in, in the Language of the request, with the devtools. */
export const RootDocument = ({ children }: { children: ReactNode }) => (
  <html lang={getLocale()}>
    <head>
      <HeadContent />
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

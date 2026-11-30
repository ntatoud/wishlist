import { createFileRoute } from "@tanstack/react-router";

import { PlaceholdersPage } from "#/modules/placeholders/placeholders-page.tsx";

export const Route = createFileRoute("/_authenticated/")({
  component: PlaceholdersPage,
  // Rendered in the browser only: a server-rendered form drops what is typed
  // before hydration.
  ssr: false,
});

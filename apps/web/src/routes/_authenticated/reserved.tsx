import { createFileRoute } from "@tanstack/react-router";

import { ReservedPage } from "#/modules/reserved/reserved-page.tsx";

export const Route = createFileRoute("/_authenticated/reserved")({
  component: ReservedPage,
});

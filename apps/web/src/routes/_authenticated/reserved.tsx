import { createFileRoute } from "@tanstack/react-router";

import { ReservedStub } from "#/modules/prototype-layout/stub-pages.tsx";

// PROTOTYPE
export const Route = createFileRoute("/_authenticated/reserved")({
  component: ReservedStub,
});

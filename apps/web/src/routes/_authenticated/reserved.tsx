import { createFileRoute } from "@tanstack/react-router";

import { ReservedPage } from "#/modules/prototype-pages/other-pages.tsx";

// PROTOTYPE
export const Route = createFileRoute("/_authenticated/reserved")({ component: ReservedPage, ssr: false });

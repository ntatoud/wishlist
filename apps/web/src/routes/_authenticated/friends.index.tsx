import { createFileRoute } from "@tanstack/react-router";

import { FriendsPage } from "#/modules/prototype-pages/other-pages.tsx";

// PROTOTYPE
export const Route = createFileRoute("/_authenticated/friends/")({ component: FriendsPage, ssr: false });

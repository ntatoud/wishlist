import { createFileRoute } from "@tanstack/react-router";

import { AppChrome } from "#/modules/prototype-pages/app-chrome.tsx";
import { InvitePage } from "#/modules/prototype-pages/other-pages.tsx";

// PROTOTYPE: the invite page, signed out (bare) or signed in (in the app chrome).
const Page = () => {
  const { currentUser } = Route.useRouteContext();
  if (!currentUser) {
    return <main className="px-4"><InvitePage signedIn={false} /></main>;
  }
  return <AppChrome name={currentUser.displayName}><InvitePage signedIn /></AppChrome>;
};

export const Route = createFileRoute("/invite/$token")({ component: Page, ssr: false });

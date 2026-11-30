import { createFileRoute } from "@tanstack/react-router";

import { PrototypeAppLayout } from "#/modules/prototype-layout/prototype-app-layout.tsx";
import { SharedWishlistStub, SignedOutShell } from "#/modules/prototype-layout/stub-pages.tsx";

// PROTOTYPE: a Share link page, reachable signed in or signed out.
const SharePage = () => {
  const { currentUser } = Route.useRouteContext();
  if (!currentUser) {
    return <SignedOutShell><SharedWishlistStub signedIn={false} /></SignedOutShell>;
  }
  return (
    <PrototypeAppLayout name={currentUser.displayName}>
      <SharedWishlistStub signedIn />
    </PrototypeAppLayout>
  );
};

export const Route = createFileRoute("/s/$token")({
  component: SharePage,
});

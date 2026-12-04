import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/_app/friends/$handle")({
  // The User's own Handle opens their own Wishlists. Handles are stored
  // lowercase; the URL may not be.
  beforeLoad: ({ context: { currentUser }, params: { handle } }) => {
    if (handle.toLowerCase() === currentUser.handle) {
      redirect({ replace: true, throw: true, to: "/" });
    }
  },
});

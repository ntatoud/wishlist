import { Button } from "@wishlist/ui/button";

import { useSignOut } from "#/modules/auth/use-sign-out.ts";

/** Signs the User out of this device. */
export const SignOutButton = () => {
  const signOut = useSignOut();

  return (
    <Button
      disabled={signOut.isPending}
      onClick={() => {
        signOut.mutate({ payload: {} });
      }}
      variant="outline"
    >
      Sign out
    </Button>
  );
};

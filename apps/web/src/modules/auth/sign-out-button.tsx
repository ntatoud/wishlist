import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { Button } from "@wishlist/ui/button";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { useForgetCurrentUser } from "#/modules/auth/current-user.ts";

/**
 * Ends the Session of this device only, then leaves for `/sign-in`. The
 * User's Sessions on other devices stay active.
 */
export const SignOutButton = () => {
  const navigate = useNavigate();
  const forgetCurrentUser = useForgetCurrentUser();

  const signOut = useMutation({
    ...api.session.signOut.mutationOptions(),
    onError: () => {
      toast.error("Could not sign you out. Try again.");
    },
    onSuccess: async () => {
      forgetCurrentUser();
      await navigate({ to: "/sign-in" });
    },
  });

  return (
    <Button
      disabled={signOut.isPending}
      onClick={() => {
        signOut.mutate({ payload: {} });
      }}
      size="sm"
      variant="ghost"
    >
      Sign out
    </Button>
  );
};

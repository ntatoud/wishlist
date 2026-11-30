import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { m } from "@wishlist/i18n/messages";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { useForgetCurrentUser } from "#/modules/auth/current-user.ts";

/**
 * Ends the Session of this device only, then leaves for `/sign-in`. The
 * User's Sessions on other devices stay active.
 */
export const useSignOut = () => {
  const navigate = useNavigate();
  const forgetCurrentUser = useForgetCurrentUser();

  return useMutation({
    ...api.session.signOut.mutationOptions(),
    onError: () => {
      toast.error(m.auth_sign_out_failed());
    },
    onSuccess: async () => {
      forgetCurrentUser();
      await navigate({ to: "/sign-in" });
    },
  });
};

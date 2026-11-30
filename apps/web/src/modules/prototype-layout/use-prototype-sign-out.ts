// PROTOTYPE: copy of SignOutButton's mutation, for menus.
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { api } from "#/lib/api.ts";
import { useForgetCurrentUser } from "#/modules/auth/current-user.ts";

export const usePrototypeSignOut = () => {
  const navigate = useNavigate();
  const forgetCurrentUser = useForgetCurrentUser();
  const signOut = useMutation({
    ...api.session.signOut.mutationOptions(),
    onSuccess: async () => {
      forgetCurrentUser();
      await navigate({ to: "/sign-in" });
    },
  });
  return () => signOut.mutate({ payload: {} });
};

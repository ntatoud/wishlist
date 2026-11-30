import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { DEV_USERS } from "@wishlist/contracts/auth/dev-sign-in";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { useForgetCurrentUser } from "#/modules/auth/current-user.ts";

/**
 * Development only: signs in as a User of `pnpm db:seed` in one click. The
 * server answers Dev sign-in only in development too. Lands on `redirect`,
 * `/` by default.
 */
export const DevSignIn = ({
  redirect = "/",
}: {
  readonly redirect?: string;
}) => {
  const navigate = useNavigate();
  const forgetCurrentUser = useForgetCurrentUser();
  const devSignIn = useMutation(api.auth.devSignIn.mutationOptions());

  const signInAs = async (email: string) => {
    try {
      await devSignIn.mutateAsync({ payload: { email } });
    } catch {
      toast.error(m.auth_dev_sign_in_failed({ email }));

      return;
    }

    forgetCurrentUser();
    await navigate({ href: redirect });
  };

  return (
    <section
      aria-labelledby="dev-sign-in"
      className="flex flex-col gap-3 rounded-2xl border border-dashed p-4"
    >
      <h2 className="text-sm font-medium" id="dev-sign-in">
        {m.auth_dev_sign_in_title()}
      </h2>
      <div className="flex flex-wrap gap-2">
        {DEV_USERS.map(({ displayName, email }) => (
          <Button
            disabled={devSignIn.isPending}
            key={email}
            onClick={async () => {
              await signInAs(email);
            }}
            size="sm"
            variant="outline"
          >
            {displayName} ({email})
          </Button>
        ))}
      </div>
    </section>
  );
};

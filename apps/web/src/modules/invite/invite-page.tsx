import { useMutation } from "@tanstack/react-query";
import {
  getRouteApi,
  Link,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { UserPlusIcon } from "lucide-react";

import { InviteNotFound } from "@wishlist/contracts/friends/friend";
import { m } from "@wishlist/i18n/messages";
import { Button, buttonVariants } from "@wishlist/ui/button";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { UserMark } from "#/modules/app/user-mark.tsx";
import { PublicLayout } from "#/modules/auth/public-layout.tsx";

const route = getRouteApi("/invite/$token");

const isInviteNotFound = Schema.is(InviteNotFound);

/**
 * Accepts the invite, then opens the inviter's Wishlist in its place: back on
 * the invite, now accepted, would only redirect there again.
 */
const AcceptButton = ({ token }: { readonly token: string }) => {
  const navigate = useNavigate();
  const router = useRouter();

  const accept = useMutation(
    api.friends.accept.mutationOptions({
      onError: async (error) => {
        if (isInviteNotFound(error)) {
          // Regenerated away meanwhile: the loader answers the dead-link page.
          await router.invalidate();

          return;
        }

        toast.error(m.invite_accept_failed());
      },
      onSuccess: async (
        { inviterHandle },
        _variables,
        _onMutateResult,
        { client }
      ) => {
        await client.invalidateQueries({ queryKey: api.friends.list.key() });
        await navigate({
          params: { handle: inviterHandle },
          replace: true,
          to: "/friends/$handle",
        });
      },
    })
  );

  return (
    <Button
      className="w-full"
      disabled={accept.isPending}
      onClick={() => {
        accept.mutate({ params: { token } });
      }}
      size="lg"
    >
      <UserPlusIcon aria-hidden />
      {m.invite_accept()}
    </Button>
  );
};

/**
 * Sign in or Sign up, then back here: nothing is accepted on the way. They
 * replace the invite, which Sign-in brings back, so it stays in history once.
 */
const SignInOrUp = ({ token }: { readonly token: string }) => {
  const search = { redirect: `/invite/${token}` };

  return (
    <div className="flex w-full flex-col gap-2">
      <Link
        className={buttonVariants({ className: "w-full", size: "lg" })}
        replace
        search={search}
        to="/sign-in"
      >
        {m.auth_sign_in_link()}
      </Link>
      <Link
        className={buttonVariants({
          className: "w-full",
          size: "lg",
          variant: "outline",
        })}
        replace
        search={search}
        to="/sign-up"
      >
        {m.auth_sign_up_link()}
      </Link>
    </div>
  );
};

/**
 * An Invite link: who invites, then Accept for a signed-in User, or Sign in
 * and Sign up for a visitor. No Wish shows before the Friendship.
 */
export const InvitePage = ({ token }: { readonly token: string }) => {
  const { inviter } = route.useLoaderData();
  const { currentUser } = route.useRouteContext();

  return (
    <PublicLayout>
      <div className="flex flex-col items-center gap-5 text-center">
        <UserMark pictureHash={null} size="lg" userId={inviter.id} />
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            {m.invite_title({ name: inviter.displayName })}
          </h1>
          <p className="text-muted-foreground text-sm">
            {m.common_handle({ handle: inviter.handle })}
          </p>
          <p className="text-muted-foreground text-sm text-pretty">
            {m.invite_description()}
          </p>
        </div>
        {currentUser === null ? (
          <SignInOrUp token={token} />
        ) : (
          <AcceptButton token={token} />
        )}
      </div>
    </PublicLayout>
  );
};

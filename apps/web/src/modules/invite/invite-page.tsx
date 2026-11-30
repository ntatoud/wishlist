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
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import { Button, buttonVariants } from "@wishlist/ui/button";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { PublicLayout } from "#/modules/auth/public-layout.tsx";

const route = getRouteApi("/invite/$token");

const isInviteNotFound = Schema.is(InviteNotFound);

/** Accepts the invite, then opens the inviter's Wishlist. */
const AcceptButton = ({ token }: { readonly token: string }) => {
  const navigate = useNavigate();
  const router = useRouter();

  const accept = useMutation(
    api.friends.accept.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, { client }) => {
        await client.invalidateQueries({ queryKey: api.friends.list.key() });
      },
    })
  );

  const onAccept = async () => {
    try {
      const { inviterId } = await accept.mutateAsync({ params: { token } });
      await navigate({
        params: { friendId: inviterId },
        to: "/friends/$friendId",
      });
    } catch (error) {
      if (isInviteNotFound(error)) {
        // Regenerated away meanwhile: the loader answers the dead-link page.
        await router.invalidate();

        return;
      }

      toast.error("Could not accept the invite. Try again.");
    }
  };

  return (
    <Button
      className="w-full"
      disabled={accept.isPending}
      onClick={onAccept}
      size="lg"
    >
      <UserPlusIcon aria-hidden />
      Accept
    </Button>
  );
};

/** Sign in or Sign up, then back here: nothing is accepted on the way. */
const SignInOrUp = ({ token }: { readonly token: string }) => {
  const search = { redirect: `/invite/${token}` };

  return (
    <div className="flex w-full flex-col gap-2">
      <Link
        className={buttonVariants({ className: "w-full", size: "lg" })}
        search={search}
        to="/sign-in"
      >
        Sign in
      </Link>
      <Link
        className={buttonVariants({
          className: "w-full",
          size: "lg",
          variant: "outline",
        })}
        search={search}
        to="/sign-up"
      >
        Sign up
      </Link>
    </div>
  );
};

/**
 * An Invite link: who invites, then Accept for a signed-in User, or Sign in
 * and Sign up for a visitor. No Wish shows before the Friendship.
 */
export const InvitePage = () => {
  const { inviter } = route.useLoaderData();
  const { token } = route.useParams();
  const { currentUser } = route.useRouteContext();

  return (
    <PublicLayout>
      <div className="flex flex-col items-center gap-5 text-center">
        <Avatar size="lg">
          <AvatarFallback>{inviter.displayName.slice(0, 1)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {inviter.displayName} invites you to be Friends
          </h1>
          <p className="text-muted-foreground text-sm">
            Friends see each other&apos;s Wishlists and can reserve a gift
            without the other knowing.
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

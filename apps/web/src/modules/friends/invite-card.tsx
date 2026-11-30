import { useMutation, useQuery } from "@tanstack/react-query";
import { CopyIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";

import { matchQuery } from "@wishlist/ui-state";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@wishlist/ui/alert-dialog";
import { Button } from "@wishlist/ui/button";
import { Skeleton } from "@wishlist/ui/skeleton";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";

/** The full URL of an Invite link, on this app's origin. */
const inviteUrl = (token: string): string =>
  new URL(`/invite/${token}`, globalThis.location.origin).href;

const RegenerateButton = () => {
  const [open, setOpen] = useState(false);

  const regenerate = useMutation(
    api.friends.regenerateInviteLink.mutationOptions({
      onSuccess: (link, _variables, _onMutateResult, { client }) => {
        client.setQueryData(
          api.friends.inviteLink.queryOptions().queryKey,
          link
        );
      },
    })
  );

  const onRegenerate = async () => {
    try {
      await regenerate.mutateAsync();
      setOpen(false);
      toast.success("New link ready. The old one no longer works.");
    } catch {
      toast.error("Could not regenerate your link. Try again.");
    }
  };

  return (
    <AlertDialog onOpenChange={setOpen} open={open}>
      <AlertDialogTrigger
        render={
          <Button aria-label="Regenerate link" size="icon-sm" variant="ghost" />
        }
      >
        <RefreshCwIcon aria-hidden />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Regenerate your Invite link?</AlertDialogTitle>
          <AlertDialogDescription>
            Your current link stops working for everyone who has it. Your
            Friends stay your Friends.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button disabled={regenerate.isPending} onClick={onRegenerate}>
            Regenerate
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

const LinkRow = ({ token }: { readonly token: string }) => {
  const url = inviteUrl(token);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link. Select it and copy it instead.");
    }
  };

  return (
    <div className="bg-muted flex items-center gap-2 rounded-lg p-2">
      <span className="flex-1 truncate font-mono text-xs">{url}</span>
      <Button onClick={copy} size="sm" variant="outline">
        <CopyIcon aria-hidden />
        Copy
      </Button>
      <RegenerateButton />
    </div>
  );
};

/** The link once loaded, or why it is not. */
const InviteLinkState = () => {
  const link = useQuery(api.friends.inviteLink.queryOptions());

  const retry = async () => {
    await link.refetch();
  };

  return matchQuery(link, {
    Error: () => (
      <p
        className="text-destructive flex items-center gap-2 text-sm"
        role="alert"
      >
        <span>Could not load your link.</span>
        <Button
          disabled={link.isFetching}
          onClick={retry}
          size="sm"
          variant="link"
        >
          Try again
        </Button>
      </p>
    ),
    Pending: () => (
      <>
        <output className="sr-only">Loading your link…</output>
        <Skeleton aria-hidden="true" className="h-12 w-full rounded-lg" />
      </>
    ),
    Success: ({ data }) => <LinkRow token={data.token} />,
  });
};

/** The User's Invite link: copy it, or regenerate it after a confirmation. */
export const InviteCard = () => (
  <section
    aria-labelledby="invite-a-friend"
    className="flex flex-col gap-2 rounded-xl border p-4"
  >
    <h2 className="font-medium" id="invite-a-friend">
      Invite a Friend
    </h2>
    <p className="text-muted-foreground text-sm">
      Anyone who opens your link and accepts becomes your Friend: you see each
      other&apos;s Wishlists.
    </p>
    <InviteLinkState />
  </section>
);

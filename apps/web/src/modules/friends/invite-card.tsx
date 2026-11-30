import { useMutation, useQuery } from "@tanstack/react-query";
import { CopyIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";

import { m } from "@wishlist/i18n/messages";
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
import { RetryAlert } from "#/modules/app/retry-alert.tsx";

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
      toast.success(m.friends_invite_regenerated());
    } catch {
      toast.error(m.friends_invite_regenerate_failed());
    }
  };

  return (
    <AlertDialog onOpenChange={setOpen} open={open}>
      <AlertDialogTrigger
        render={
          <Button
            aria-label={m.friends_invite_regenerate_label()}
            size="icon-sm"
            variant="ghost"
          />
        }
      >
        <RefreshCwIcon aria-hidden />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {m.friends_invite_regenerate_title()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {m.friends_invite_regenerate_description()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.common_cancel()}</AlertDialogCancel>
          <Button disabled={regenerate.isPending} onClick={onRegenerate}>
            {m.friends_invite_regenerate_confirm()}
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
      toast.success(m.friends_invite_copied());
    } catch {
      toast.error(m.friends_invite_copy_failed());
    }
  };

  return (
    <div className="bg-muted flex items-center gap-2 rounded-lg p-2">
      <span className="flex-1 truncate font-mono text-xs">{url}</span>
      <Button onClick={copy} size="sm" variant="outline">
        <CopyIcon aria-hidden />
        {m.friends_invite_copy()}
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
      <RetryAlert
        isRetrying={link.isFetching}
        message={m.friends_invite_load_failed()}
        onRetry={retry}
      />
    ),
    Pending: () => (
      <>
        <output className="sr-only">{m.friends_invite_loading()}</output>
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
      {m.friends_invite_title()}
    </h2>
    <p className="text-muted-foreground text-sm">
      {m.friends_invite_description()}
    </p>
    <InviteLinkState />
  </section>
);

import { useMutation, useQuery } from "@tanstack/react-query";
import { CopyIcon, RefreshCwIcon, Share2Icon } from "lucide-react";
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
} from "@wishlist/ui/alert-dialog";
import { Button } from "@wishlist/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@wishlist/ui/popover";
import { Skeleton } from "@wishlist/ui/skeleton";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { RetryAlert } from "#/modules/app/retry-alert.tsx";

/** The full URL of an Invite link, on this app's origin. */
const inviteUrl = (token: string): string =>
  new URL(`/invite/${token}`, globalThis.location.origin).href;

/** Asks before the old link stops working, then regenerates it. */
const RegenerateDialog = ({
  onOpenChange,
  open,
}: {
  readonly onOpenChange: (open: boolean) => void;
  readonly open: boolean;
}) => {
  const regenerate = useMutation(
    api.friends.regenerateInviteLink.mutationOptions({
      onError: () => {
        toast.error(m.friends_invite_regenerate_failed());
      },
      onSuccess: (link, _variables, _onMutateResult, { client }) => {
        client.setQueryData(
          api.friends.inviteLink.queryOptions().queryKey,
          link
        );
        onOpenChange(false);
        toast.success(m.friends_invite_regenerated());
      },
    })
  );

  return (
    <AlertDialog onOpenChange={onOpenChange} open={open}>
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
          <Button
            disabled={regenerate.isPending}
            onClick={() => {
              regenerate.mutate();
            }}
          >
            {m.friends_invite_regenerate_confirm()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

const LinkRow = ({
  onRegenerate,
  token,
}: {
  readonly onRegenerate: () => void;
  readonly token: string;
}) => {
  const url = inviteUrl(token);

  const copy = async () => {
    await navigator.clipboard
      .writeText(url)
      .then(() => toast.success(m.friends_invite_copied()))
      .catch(() => toast.error(m.friends_invite_copy_failed()));
  };

  return (
    <div className="bg-muted flex items-center gap-1 rounded-full py-1 pr-1 pl-3">
      <span className="mr-1 flex-1 truncate font-mono text-xs">{url}</span>
      <Button
        aria-label={m.friends_invite_copy()}
        onClick={copy}
        size="icon-sm"
        variant="outline"
      >
        <CopyIcon aria-hidden />
      </Button>
      <Button
        aria-label={m.friends_invite_regenerate_label()}
        onClick={onRegenerate}
        size="icon-sm"
        variant="ghost"
      >
        <RefreshCwIcon aria-hidden />
      </Button>
    </div>
  );
};

/** The link once loaded, or why it is not. */
const InviteLinkState = ({
  onRegenerate,
}: {
  readonly onRegenerate: () => void;
}) => {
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
    Success: ({ data }) => (
      <LinkRow onRegenerate={onRegenerate} token={data.token} />
    ),
  });
};

/**
 * A Share button that opens the User's Invite link: copy it, or regenerate it
 * after a confirmation. The confirmation lives outside the popover, which
 * closes when it opens.
 */
export const InviteShare = ({
  variant = "outline",
}: {
  readonly variant?: "default" | "outline";
}) => {
  const [sharing, setSharing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const askToRegenerate = () => {
    setSharing(false);
    setConfirming(true);
  };

  return (
    <>
      <Popover onOpenChange={setSharing} open={sharing}>
        <PopoverTrigger render={<Button size="sm" variant={variant} />}>
          <Share2Icon aria-hidden />
          {m.friends_share()}
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80">
          <PopoverHeader>
            <PopoverTitle>{m.friends_invite_title()}</PopoverTitle>
            <PopoverDescription>
              {m.friends_invite_description()}
            </PopoverDescription>
          </PopoverHeader>
          <InviteLinkState onRegenerate={askToRegenerate} />
        </PopoverContent>
      </Popover>
      <RegenerateDialog onOpenChange={setConfirming} open={confirming} />
    </>
  );
};

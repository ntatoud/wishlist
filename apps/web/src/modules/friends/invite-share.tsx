import {
  RiFileCopyLine,
  RiMessage2Line,
  RiMoreLine,
  RiRefreshLine,
  RiShareLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { useMutation } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { Effect, Schema } from "effect";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import type { ReactNode } from "react";
import { siFacebook, siTelegram, siWhatsapp } from "simple-icons";
import type { SimpleIcon } from "simple-icons";

import { m } from "@zenvie/i18n/messages";
import { getLocale } from "@zenvie/i18n/runtime";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@zenvie/ui/alert-dialog";
import { Button } from "@zenvie/ui/button";
import { Field, FieldLabel } from "@zenvie/ui/field";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useResponsiveDialogController,
} from "@zenvie/ui/responsive-dialog";
import { Skeleton } from "@zenvie/ui/skeleton";
import { Textarea } from "@zenvie/ui/textarea";
import { toast } from "@zenvie/ui/toast";

import { api } from "#/lib/api.ts";
import { QueryStates } from "#/modules/app/query-states.tsx";
import type { QueryMessages } from "#/modules/app/query-states.tsx";
import { UserMark } from "#/modules/app/user-mark.tsx";
import {
  shareTargets,
  shareText,
  shareUrl,
} from "#/modules/friends/share-targets.ts";
import type { ShareTarget } from "#/modules/friends/share-targets.ts";
import { withLinkLanguage } from "#/modules/preferences/link-language.ts";

const MESSAGES = {
  loadFailed: m.friends_invite_load_failed,
  loading: m.friends_invite_loading,
} satisfies QueryMessages;

/** The full URL of an Invite link, on this app's origin, in the User's Language. */
const inviteUrl = (token: string): string =>
  withLinkLanguage(
    new URL(`/invite/${token}`, globalThis.location.origin),
    getLocale()
  ).href;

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

/** Out of the QR code's 128 units: the hole in its middle, and the User's mark inside it, 4 units narrower. */
const MARK_HOLE = 32;

/** An empty image: the hole only clears the modules under the mark, which the `UserMark` above draws. */
const EMPTY_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";

/**
 * The QR code is black on white whatever the theme: some readers miss an
 * inverted one. The User's mark covers its middle; the highest error
 * correction lets a reader rebuild the modules under it.
 */
const InviteQrCode = ({ url }: { readonly url: string }) => {
  const user = useRouteContext({
    from: "__root__",
    select: (context) => context.currentUser,
  });

  return (
    <div className="relative mx-auto size-56 shrink-0">
      <QRCodeSVG
        bgColor="#ffffff"
        className="size-full rounded-2xl"
        fgColor="#000000"
        imageSettings={
          user
            ? {
                excavate: true,
                height: MARK_HOLE,
                src: EMPTY_IMAGE,
                width: MARK_HOLE,
              }
            : undefined
        }
        level="H"
        marginSize={2}
        title={m.friends_invite_qr()}
        value={url}
      />
      {user ? (
        <UserMark
          className="absolute inset-0 m-auto size-13"
          pictureHash={user.pictureHash}
          userId={user.id}
        />
      ) : null}
    </div>
  );
};

const LinkRow = ({
  onRegenerate,
  url,
}: {
  readonly onRegenerate: () => void;
  readonly url: string;
}) => {
  const copy = async () => {
    await navigator.clipboard
      .writeText(url)
      .then(() => toast.success(m.friends_invite_copied()))
      .catch(() => toast.error(m.friends_invite_copy_failed()));
  };

  return (
    <div className="bg-muted flex items-center gap-1 rounded-full p-1">
      {/* The whole link copies it, not only its icon. */}
      <Button
        aria-label={m.friends_invite_copy()}
        className="min-w-0 flex-1 justify-between rounded-full pl-2 font-normal"
        onClick={copy}
        size="sm"
        variant="ghost"
      >
        <span className="truncate font-mono text-xs">{url}</span>
        <RiFileCopyLine aria-hidden />
      </Button>
      <Button
        aria-label={m.friends_invite_regenerate_label()}
        onClick={onRegenerate}
        size="icon-sm"
        variant="ghost"
      >
        <RiRefreshLine aria-hidden />
      </Button>
    </div>
  );
};

/** A brand's logo, in the color of the text around it. */
const BrandIcon = ({ icon }: { readonly icon: SimpleIcon }) => (
  <svg aria-hidden fill="currentColor" viewBox="0 0 24 24">
    <path d={icon.path} />
  </svg>
);

const iconOf = (Icon: RemixiconComponentType) => <Icon aria-hidden />;

const targets: Record<ShareTarget, { icon: ReactNode; label: () => string }> = {
  facebook: {
    icon: <BrandIcon icon={siFacebook} />,
    label: m.friends_invite_send_facebook,
  },
  sms: {
    icon: iconOf(RiMessage2Line),
    label: m.friends_invite_send_sms,
  },
  telegram: {
    icon: <BrandIcon icon={siTelegram} />,
    label: m.friends_invite_send_telegram,
  },
  whatsapp: {
    icon: <BrandIcon icon={siWhatsapp} />,
    label: m.friends_invite_send_whatsapp,
  },
};

/** How the share sheet of the device rejects when the User closes it. */
const isAbort = Schema.is(
  Schema.Struct({ name: Schema.Literal("AbortError") })
);

/** The share sheet of the device, where there is one: it reaches every app, not only those listed. */
const canShareNatively = (): boolean =>
  typeof navigator !== "undefined" && "share" in navigator;

/** A round icon with its app's name under it, as in a phone's share sheet. */
const tileClassName =
  "group focus-visible:ring-ring/50 flex w-18 shrink-0 snap-start flex-col items-center gap-2 rounded-2xl py-1 text-center text-xs outline-none focus-visible:ring-3";

const TileIcon = ({ children }: { readonly children: ReactNode }) => (
  <span className="bg-muted group-hover:bg-accent flex size-14 items-center justify-center rounded-full transition-colors *:size-6">
    {children}
  </span>
);

const shareNatively = async (text: string) => {
  await Effect.runPromise(
    Effect.tryPromise({
      catch: (error) => ({ closed: isAbort(error) }),
      try: async () => {
        await navigator.share({ text });
      },
    }).pipe(
      Effect.catch(({ closed }) =>
        // The User closed the share sheet: nothing to tell.
        Effect.sync(() => {
          if (!closed) {
            toast.error(m.friends_invite_share_failed());
          }
        })
      )
    )
  );
};

const ShareTargets = ({
  content,
}: {
  readonly content: { readonly message: string; readonly url: string };
}) => (
  <section
    aria-label={m.friends_invite_send_with()}
    className="flex flex-col gap-3"
  >
    <h3 className="text-sm font-medium">{m.friends_invite_send_with()}</h3>
    {/* One row: on a phone it scrolls sideways, from one edge of the card to the other. */}
    <div className="-mx-6 flex snap-x scroll-px-6 scrollbar-none gap-2 overflow-x-auto px-6">
      {shareTargets.map((target) => (
        <a
          className={tileClassName}
          href={shareUrl(target, content)}
          key={target}
          rel="noopener noreferrer"
          target="_blank"
        >
          <TileIcon>{targets[target].icon}</TileIcon>
          {targets[target].label()}
        </a>
      ))}
      {canShareNatively() ? (
        <Button
          className={`${tileClassName} h-auto justify-start border-0 px-0 font-normal hover:bg-transparent dark:hover:bg-transparent`}
          onClick={async () => {
            await shareNatively(shareText(content.message, content.url));
          }}
          variant="ghost"
        >
          <TileIcon>
            <RiMoreLine aria-hidden />
          </TileIcon>
          {m.friends_invite_send_more()}
        </Button>
      ) : null}
    </div>
  </section>
);

const SendWith = ({ url }: { readonly url: string }) => {
  const [message, setMessage] = useState<string>(
    m.friends_invite_message_default
  );

  return (
    <>
      <Field>
        <FieldLabel>{m.friends_invite_message_label()}</FieldLabel>
        <Textarea
          onChange={(event) => {
            setMessage(event.target.value);
          }}
          value={message}
        />
      </Field>
      <ShareTargets content={{ message, url }} />
    </>
  );
};

const InviteLink = ({
  onRegenerate,
  url,
}: {
  readonly onRegenerate: () => void;
  readonly url: string;
}) => (
  <>
    <InviteQrCode url={url} />
    <LinkRow onRegenerate={onRegenerate} url={url} />
    <SendWith url={url} />
  </>
);

const InviteLinkSkeleton = () => (
  <>
    <Skeleton aria-hidden="true" className="mx-auto size-56 rounded-2xl" />
    <Skeleton aria-hidden="true" className="h-10 w-full rounded-full" />
  </>
);

/** The link once loaded, or why it is not. */
const InviteLinkState = ({
  onRegenerate,
}: {
  readonly onRegenerate: () => void;
}) => (
  <QueryStates
    messages={MESSAGES}
    options={api.friends.inviteLink.queryOptions()}
    skeleton={<InviteLinkSkeleton />}
  >
    {(link) => (
      <InviteLink onRegenerate={onRegenerate} url={inviteUrl(link.token)} />
    )}
  </QueryStates>
);

/**
 * A Share button that opens the User's Invite link in a drawer (a dialog on a
 * laptop): scan its QR code, copy it, send it through an app with a message,
 * or regenerate it after a confirmation. The confirmation lives outside the
 * drawer, which closes when it opens.
 */
export const InviteShare = ({
  variant = "outline",
}: {
  readonly variant?: "default" | "outline";
}) => {
  const sharing = useResponsiveDialogController();
  const [confirming, setConfirming] = useState(false);

  const askToRegenerate = () => {
    sharing.close();
    setConfirming(true);
  };

  return (
    <>
      <Button
        onClick={async () => await sharing.open()}
        size="sm"
        variant={variant}
      >
        <RiShareLine aria-hidden />
        {m.friends_share()}
      </Button>
      <ResponsiveDialog controller={sharing}>
        <ResponsiveDialogContent size="tall">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              {m.friends_invite_title()}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {m.friends_invite_description()}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          {/* `min-w-0`: in the dialog's grid, the full link would widen the column past the dialog. */}
          <div className="flex min-w-0 flex-col gap-6">
            <InviteLinkState onRegenerate={askToRegenerate} />
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
      <RegenerateDialog onOpenChange={setConfirming} open={confirming} />
    </>
  );
};

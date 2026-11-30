// PROTOTYPE: one rough take each: Reserved, Friends, the invite page, Account.
import { Link, useNavigate } from "@tanstack/react-router";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@wishlist/ui/menu";
import { ChevronRightIcon, CopyIcon, GiftIcon, MessageSquareIcon, MoreHorizontalIcon, RefreshCwIcon, SparklesIcon, XIcon } from "lucide-react";

import { ConfirmDialog, ReserveDialog, useDialog } from "./dialogs.tsx";
import { reasonForReserver, useStore } from "./store.tsx";
import type { Friend, FriendWish } from "./store.tsx";

const Title = ({ children }: { children: string }) => <h1 className="mb-5 font-heading font-semibold text-2xl tracking-tight">{children}</h1>;

export const ReservedPage = () => {
  const store = useStore();
  const comment = useDialog<{ friend: Friend; wish: FriendWish }>();
  const groups = store.friends
    .map((friend) => ({ friend, wishes: friend.wishes.filter((w) => w.reservedBy === store.me) }))
    .filter((g) => g.wishes.length > 0);

  return (
    <>
      <Title>Reserved</Title>
      <div className="flex flex-col gap-6">
        {groups.map(({ friend, wishes }) => (
          <section key={friend.id}>
            <Link className="mb-2 flex items-center gap-1 text-sm" params={{ friendId: friend.id }} search={true} to="/friends/$friendId">
              <span className="font-medium">{friend.name}</span><span className="text-muted-foreground">· {friend.wishlist}</span><ChevronRightIcon className="size-4 text-muted-foreground" />
            </Link>
            <ul className="flex flex-col divide-y rounded-xl border">
              {wishes.map((wish) => (
                <li className="flex flex-col gap-1 p-3" key={wish.id}>
                  <div className="flex items-center gap-2">
                    <span className="flex-1">{wish.title}</span>
                    <span className="text-muted-foreground text-sm tabular-nums">{wish.price}</span>
                  </div>
                  {wish.comment && <p className="flex items-center gap-1 text-muted-foreground text-xs italic"><MessageSquareIcon className="size-3" />{wish.comment}</p>}
                  {wish.updatedSinceReserved && <p className="flex items-center gap-1 text-primary text-xs"><SparklesIcon className="size-3" /> Updated since you reserved it</p>}
                  <div className="flex gap-2">
                    <Button onClick={() => comment.open({ friend, wish })} size="sm" variant="outline">Comment</Button>
                    <Button onClick={() => store.cancel(friend.id, wish.id)} size="sm" variant="ghost">Cancel</Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {store.extras.length > 0 && (
          <section>
            <h2 className="mb-2 text-muted-foreground text-sm">No longer on a Wishlist</h2>
            <ul className="flex flex-col divide-y rounded-xl border bg-muted/40 text-muted-foreground">
              {store.extras.map((entry, index) => {
                if (entry.kind === "active") return null;
                const title = entry.kind === "wishlist-deleted" ? entry.titles.join(", ") : entry.title;
                const why = {
                  archived: entry.kind === "archived" ? reasonForReserver(entry.friend.split(" ")[0] ?? "", entry.reason) : "",
                  removed: `${entry.friend.split(" ")[0]} removed it`,
                  "wishlist-deleted": entry.kind === "wishlist-deleted" ? `${entry.friend.split(" ")[0]} deleted the Wishlist "${entry.wishlist}"` : "",
                }[entry.kind];
                return (
                  <li className="flex items-center gap-3 p-3" key={title}>
                    <div className="flex-1">
                      <p>{title}</p>
                      <p className="text-xs">{entry.friend} · {why}</p>
                    </div>
                    {entry.kind === "archived" ? (
                      <Badge variant="secondary">Archived</Badge>
                    ) : (
                      <Button aria-label="Dismiss" onClick={() => store.dismiss(index)} size="icon-sm" variant="ghost"><XIcon /></Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
      {comment.target && (
        <ReserveDialog
          {...comment.props}
          editing
          initial={comment.target.wish.comment}
          onSave={(c) => comment.target && store.setComment(comment.target.friend.id, comment.target.wish.id, c)}
          title={comment.target.wish.title}
        />
      )}
    </>
  );
};

export const FriendsPage = () => {
  const store = useStore();
  const regenerate = useDialog<true>();
  const remove = useDialog<Friend>();
  const link = `https://wishlist.app/invite/${store.inviteToken}`;
  const mineOn = (f: Friend) => f.wishes.filter((w) => w.reservedBy === store.me).length;

  return (
    <>
      <Title>Friends</Title>
      <section className="mb-6 flex flex-col gap-2 rounded-xl border p-4">
        <p className="font-medium">Invite a Friend</p>
        <p className="text-muted-foreground text-sm">Anyone who opens your link and accepts becomes your Friend: you see each other's Wishlists.</p>
        <div className="flex items-center gap-2 rounded-lg bg-muted p-2">
          <span className="flex-1 truncate font-mono text-xs">{link}</span>
          <Button onClick={() => void navigator.clipboard?.writeText(link)} size="sm" variant="outline"><CopyIcon /> Copy</Button>
          <Button aria-label="Regenerate link" onClick={() => regenerate.open(true)} size="icon-sm" variant="ghost"><RefreshCwIcon /></Button>
        </div>
      </section>
      <ul className="flex flex-col divide-y rounded-xl border">
        {store.friends.map((friend) => (
          <li className="flex items-center gap-3 p-3" key={friend.id}>
            <Avatar><AvatarFallback>{friend.name.slice(0, 1)}</AvatarFallback></Avatar>
            <Link className="flex-1" params={{ friendId: friend.id }} search={true} to="/friends/$friendId">
              <p className="font-medium">{friend.name}</p>
              <p className="text-muted-foreground text-xs">{friend.wishlist} · {friend.wishes.length} Wishes</p>
            </Link>
            <Menu>
              <MenuTrigger render={<button aria-label={`Actions for ${friend.name}`} className="rounded-full p-1" type="button" />}><MoreHorizontalIcon className="size-4" /></MenuTrigger>
              <MenuContent><MenuItem onClick={() => remove.open(friend)}>Remove Friend</MenuItem></MenuContent>
            </Menu>
          </li>
        ))}
      </ul>
      {regenerate.target && (
        <ConfirmDialog
          {...regenerate.props}
          action="Regenerate"
          description="Your current link stops working for everyone who has it. Your Friends stay your Friends."
          onConfirm={store.regenerate}
          title="Regenerate your invite link?"
        />
      )}
      {remove.target && (
        <ConfirmDialog
          {...remove.props}
          action="Remove"
          description={`You will no longer see each other's Wishlists. Your ${mineOn(remove.target)} Reservations on ${remove.target.name.split(" ")[0]}'s Wishlist will be cancelled, along with any ${remove.target.name.split(" ")[0]} made on yours.`}
          onConfirm={() => remove.target && store.removeFriend(remove.target.id)}
          title={`Remove ${remove.target.name}?`}
        />
      )}
    </>
  );
};

export const InvitePage = ({ signedIn }: { signedIn: boolean }) => {
  const navigate = useNavigate();
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-sm flex-col items-center justify-center gap-5 text-center">
      <Avatar size="lg"><AvatarFallback>A</AvatarFallback></Avatar>
      <div>
        <h1 className="font-heading font-semibold text-2xl tracking-tight">Alice Martin invites you to be Friends</h1>
        <p className="mt-1 text-muted-foreground text-sm">Friends see each other's Wishlists and can reserve a gift without the other knowing.</p>
      </div>
      {signedIn ? (
        <Button className="w-full" onClick={() => void navigate({ params: { friendId: "alice" }, to: "/friends/$friendId" })} size="lg"><GiftIcon /> Accept</Button>
      ) : (
        <div className="flex w-full flex-col gap-2">
          <Button className="w-full" onClick={() => void navigate({ search: { redirect: "/invite/demo" }, to: "/sign-in" })} size="lg">Sign in to accept</Button>
          <Button className="w-full" onClick={() => void navigate({ to: "/sign-up" })} size="lg" variant="outline">Create an account</Button>
        </div>
      )}
    </div>
  );
};

export const AccountPage = ({ name }: { name: string }) => (
  <>
    <Title>Account</Title>
    <dl className="grid grid-cols-[7rem_1fr] gap-y-3 rounded-xl border p-4 text-sm">
      <dt className="text-muted-foreground">Display name</dt><dd>{name}</dd>
      <dt className="text-muted-foreground">Email</dt><dd>you@example.com</dd>
    </dl>
    <Button className="mt-4 w-full md:w-auto" variant="outline">Sign out</Button>
  </>
);

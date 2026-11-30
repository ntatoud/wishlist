// PROTOTYPE: a Friend's Wishlist, three variants. A: list + bottom sheet, B: available / reserved sections, C: cards with a big button.
import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback } from "@wishlist/ui/avatar";
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@wishlist/ui/sheet";
import { ChevronLeftIcon, ExternalLinkIcon, MessageSquareIcon, SparklesIcon } from "lucide-react";
import { useState } from "react";

import { ReserveDialog, useDialog } from "./dialogs.tsx";
import { useStore } from "./store.tsx";
import type { Friend, FriendWish } from "./store.tsx";
import { Switcher, useVariant } from "./switcher.tsx";

const useActions = (friend: Friend) => {
  const store = useStore();
  const reserve = useDialog<{ wish: FriendWish; editing: boolean }>();
  const dialogs = reserve.target && (
    <ReserveDialog
      {...reserve.props}
      editing={reserve.target.editing}
      initial={reserve.target.wish.comment}
      key={reserve.target.wish.id}
      onSave={(c) => {
        if (!reserve.target) return;
        if (reserve.target.editing) store.setComment(friend.id, reserve.target.wish.id, c);
        else store.reserve(friend.id, reserve.target.wish.id, c);
      }}
      title={reserve.target.wish.title}
    />
  );
  return {
    cancel: (w: FriendWish) => store.cancel(friend.id, w.id),
    dialogs,
    editComment: (wish: FriendWish) => reserve.open({ editing: true, wish }),
    me: store.me,
    reserve: (wish: FriendWish) => reserve.open({ editing: false, wish }),
  };
};

const Header = ({ friend }: { friend: Friend }) => (
  <div className="mb-5">
    <Link className="mb-2 flex items-center gap-1 text-muted-foreground text-sm" search={true} to="/friends"><ChevronLeftIcon className="size-4" /> Friends</Link>
    <p className="text-muted-foreground text-sm">{friend.name}'s Wishlist</p>
    <h1 className="font-heading font-semibold text-2xl tracking-tight">{friend.wishlist}</h1>
  </div>
);

const Updated = () => (
  <span className="flex items-center gap-1 text-primary text-xs"><SparklesIcon className="size-3" /> Updated since you reserved it</span>
);

const Comment = ({ text }: { text?: string }) =>
  text ? <p className="flex items-start gap-1 text-muted-foreground text-xs italic"><MessageSquareIcon className="mt-0.5 size-3 shrink-0" />{text}</p> : null;

const Details = ({ wish }: { wish: FriendWish }) => (
  <>
    {wish.note && <p className="text-muted-foreground text-sm">{wish.note}</p>}
    {wish.url && <a className="flex items-center gap-1 text-muted-foreground text-xs underline" href={wish.url}><ExternalLinkIcon className="size-3" />{new URL(wish.url).host}</a>}
  </>
);

const Status = ({ wish, me }: { wish: FriendWish; me: string }) => {
  if (!wish.reservedBy) return <Badge variant="outline">Available</Badge>;
  return <Badge variant={wish.reservedBy === me ? "default" : "secondary"}>{wish.reservedBy === me ? "Reserved by you" : `Reserved by ${wish.reservedBy}`}</Badge>;
};

const VariantA = ({ friend }: { friend: Friend }) => {
  const a = useActions(friend);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = friend.wishes.find((w) => w.id === selectedId);
  const close = () => setSelectedId(null);

  return (
    <>
      <Header friend={friend} />
      <ul className="flex flex-col divide-y rounded-xl border">
        {friend.wishes.map((wish) => (
          <li key={wish.id}>
            <button className="flex w-full items-start gap-3 p-4 text-left" onClick={() => setSelectedId(wish.id)} type="button">
              <div className="flex flex-1 flex-col gap-1">
                <p className="font-medium">{wish.title}</p>
                {wish.price && <p className="text-muted-foreground text-sm tabular-nums">{wish.price}</p>}
                {wish.reservedBy === a.me && wish.updatedSinceReserved && <Updated />}
              </div>
              <Status me={a.me} wish={wish} />
            </button>
          </li>
        ))}
      </ul>
      <Sheet onOpenChange={(o) => { if (!o) close(); }} open={selected !== undefined} side="bottom">
        <SheetContent>
          {selected && (
            <>
              <SheetHeader><SheetTitle>{selected.title}</SheetTitle></SheetHeader>
              <div className="flex flex-col gap-3 px-4 pb-6">
                <Details wish={selected} />
                <Status me={a.me} wish={selected} />
                <Comment text={selected.comment} />
                {selected.reservedBy === a.me && selected.updatedSinceReserved && <Updated />}
                {!selected.reservedBy && <Button onClick={() => { a.reserve(selected); close(); }}>Reserve</Button>}
                {selected.reservedBy === a.me && (
                  <div className="flex gap-2">
                    <Button className="flex-1" onClick={() => { a.editComment(selected); close(); }} variant="outline">Edit comment</Button>
                    <Button className="flex-1" onClick={() => { a.cancel(selected); close(); }} variant="ghost">Cancel reservation</Button>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      {a.dialogs}
    </>
  );
};

const VariantB = ({ friend }: { friend: Friend }) => {
  const a = useActions(friend);
  const available = friend.wishes.filter((w) => !w.reservedBy);
  const reserved = friend.wishes.filter((w) => w.reservedBy);

  return (
    <>
      <Header friend={friend} />
      <h2 className="mb-2 font-medium text-sm">Still available · {available.length}</h2>
      <ul className="mb-6 flex flex-col gap-2">
        {available.map((wish) => (
          <li className="flex items-start gap-3 rounded-xl border p-3" key={wish.id}>
            <div className="flex flex-1 flex-col gap-0.5">
              <p className="font-medium">{wish.title} {wish.price && <span className="font-normal text-muted-foreground text-sm tabular-nums">· {wish.price}</span>}</p>
              <Details wish={wish} />
            </div>
            <Button onClick={() => a.reserve(wish)} size="sm">Reserve</Button>
          </li>
        ))}
      </ul>
      <h2 className="mb-2 font-medium text-muted-foreground text-sm">Already reserved · {reserved.length}</h2>
      <ul className="flex flex-col gap-2">
        {reserved.map((wish) => {
          const mine = wish.reservedBy === a.me;
          return (
            <li className={["flex flex-col gap-1 rounded-xl border p-3", mine ? "border-primary/40 bg-primary/5" : "bg-muted/40 text-muted-foreground"].join(" ")} key={wish.id}>
              <div className="flex items-center gap-2">
                <Avatar size="sm"><AvatarFallback>{mine ? "Y" : wish.reservedBy?.slice(0, 1)}</AvatarFallback></Avatar>
                <p className="flex-1">{wish.title}</p>
                <span className="text-xs">{mine ? "You" : wish.reservedBy}</span>
              </div>
              <Comment text={wish.comment} />
              {mine && wish.updatedSinceReserved && <Updated />}
              {mine && (
                <div className="flex gap-2">
                  <Button onClick={() => a.editComment(wish)} size="sm" variant="outline">Comment</Button>
                  <Button onClick={() => a.cancel(wish)} size="sm" variant="ghost">Cancel</Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {a.dialogs}
    </>
  );
};

const VariantC = ({ friend }: { friend: Friend }) => {
  const a = useActions(friend);
  return (
    <>
      <Header friend={friend} />
      <div className="flex flex-col gap-3">
        {friend.wishes.map((wish) => {
          const mine = wish.reservedBy === a.me;
          const taken = wish.reservedBy && !mine;
          return (
            <article className={["flex flex-col gap-3 rounded-2xl border p-4", taken ? "opacity-60" : ""].join(" ")} key={wish.id}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-medium text-lg leading-snug">{wish.title}</h3>
                {wish.price && <span className="font-heading font-semibold tabular-nums">{wish.price}</span>}
              </div>
              <Details wish={wish} />
              {wish.reservedBy && <Status me={a.me} wish={wish} />}
              <Comment text={wish.comment} />
              {mine && wish.updatedSinceReserved && <Updated />}
              {!wish.reservedBy && <Button className="w-full" onClick={() => a.reserve(wish)} size="lg">I'll give this one</Button>}
              {mine && (
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => a.editComment(wish)} variant="outline">Edit comment</Button>
                  <Button onClick={() => a.cancel(wish)} variant="ghost">Cancel</Button>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {a.dialogs}
    </>
  );
};

const byKey = { A: VariantA, B: VariantB, C: VariantC };

export const FriendWishlistPage = ({ friendId }: { friendId: string }) => {
  const friend = useStore().friends.find((f) => f.id === friendId);
  const Variant = byKey[useVariant()];
  if (!friend) return <p className="text-muted-foreground">You are not Friends with this person.</p>;
  return (
    <>
      {friend.wishes.length === 0 ? (
        <><Header friend={friend} /><p className="text-muted-foreground">{friend.name} hasn't added any Wishes yet.</p></>
      ) : (
        <Variant friend={friend} />
      )}
      <Switcher names={{ A: "List + sheet", B: "Sections", C: "Cards" }} />
    </>
  );
};

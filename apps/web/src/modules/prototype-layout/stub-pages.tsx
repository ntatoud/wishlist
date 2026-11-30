// PROTOTYPE: fake page bodies so the chrome is judged with real density.
import { Link } from "@tanstack/react-router";
import { Badge } from "@wishlist/ui/badge";
import { Button } from "@wishlist/ui/button";
import { CopyIcon, ExternalLinkIcon, PlusIcon, RefreshCwIcon } from "lucide-react";

import { myWishlist, reservedOn, sharedWishlist } from "./stub-data.ts";

export const MyWishlistStub = () => (
  <div className="flex flex-col gap-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-muted-foreground text-sm">My Wishlist</p>
        <h1 className="font-heading font-semibold text-2xl tracking-tight">{myWishlist.name}</h1>
      </div>
      <Button><PlusIcon /> Add a Wish</Button>
    </div>
    <div className="flex items-center gap-2 rounded-lg border p-2 text-sm">
      <span className="flex-1 truncate font-mono text-muted-foreground">{myWishlist.shareUrl}</span>
      <Button size="sm" variant="outline"><CopyIcon /> Copy link</Button>
      <Button aria-label="Regenerate link" size="sm" variant="ghost"><RefreshCwIcon /></Button>
    </div>
    <ul className="flex flex-col divide-y rounded-lg border">
      {myWishlist.wishes.map((wish) => (
        <li className="flex items-start gap-3 p-4" key={wish.id}>
          <div className="flex-1">
            <p className="font-medium">{wish.title}</p>
            {wish.note && <p className="text-muted-foreground text-sm">{wish.note}</p>}
            {wish.url && <p className="flex items-center gap-1 text-muted-foreground text-xs"><ExternalLinkIcon className="size-3" />{wish.url}</p>}
          </div>
          {wish.price && <span className="text-sm tabular-nums">{wish.price}</span>}
        </li>
      ))}
    </ul>
  </div>
);

export const ReservedStub = () => (
  <div className="flex flex-col gap-6">
    <h1 className="font-heading font-semibold text-2xl tracking-tight">Reserved</h1>
    {reservedOn.map((group) => (
      <section className="flex flex-col gap-2" key={group.wishlist}>
        <h2 className="text-sm"><span className="font-medium">{group.owner}</span> <span className="text-muted-foreground">· {group.wishlist}</span></h2>
        <ul className="flex flex-col divide-y rounded-lg border">
          {group.wishes.map((wish) => (
            <li className="flex items-center gap-3 p-3" key={wish.id}>
              <span className="flex-1">{wish.title}</span>
              <span className="text-muted-foreground text-sm tabular-nums">{wish.price}</span>
              <Button size="sm" variant="ghost">Cancel</Button>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);

export const AccountStub = ({ name }: { name: string }) => (
  <div className="flex flex-col gap-6">
    <h1 className="font-heading font-semibold text-2xl tracking-tight">Account</h1>
    <dl className="grid grid-cols-[8rem_1fr] gap-y-3 rounded-lg border p-4 text-sm">
      <dt className="text-muted-foreground">Display name</dt><dd>{name}</dd>
      <dt className="text-muted-foreground">Email</dt><dd>you@example.com</dd>
    </dl>
    <Button className="self-start" variant="outline">Sign out</Button>
  </div>
);

export const SharedWishlistStub = ({ signedIn }: { signedIn: boolean }) => (
  <div className="flex flex-col gap-6">
    <div>
      <p className="text-muted-foreground text-sm">{sharedWishlist.owner}'s Wishlist</p>
      <h1 className="font-heading font-semibold text-2xl tracking-tight">{sharedWishlist.name}</h1>
    </div>
    {!signedIn && (
      <p className="rounded-lg bg-muted p-3 text-sm">
        <Link className="font-medium underline" to="/sign-in">Sign in</Link> to reserve a Wish and see what others have reserved.
      </p>
    )}
    <ul className="flex flex-col divide-y rounded-lg border">
      {sharedWishlist.wishes.map((wish) => (
        <li className="flex items-center gap-3 p-4" key={wish.id}>
          <span className="flex-1 font-medium">{wish.title}</span>
          <span className="text-muted-foreground text-sm tabular-nums">{wish.price}</span>
          {signedIn && (wish.reservedBy
            ? <Badge variant={wish.reservedBy === "You" ? "default" : "secondary"}>Reserved by {wish.reservedBy}</Badge>
            : <Button size="sm" variant="outline">Reserve</Button>)}
        </li>
      ))}
    </ul>
  </div>
);

/** The chrome of a Share link page seen signed out. */
export const SignedOutShell = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-dvh flex-col">
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-6">
        <span className="font-heading font-semibold tracking-tight">Wishlist</span>
        <div className="flex gap-2">
          <Link className="text-sm" to="/sign-in">Sign in</Link>
          <Link className="text-sm text-muted-foreground" to="/sign-up">Sign up</Link>
        </div>
      </div>
    </header>
    <main className="mx-auto w-full max-w-3xl px-6 py-8">{children}</main>
  </div>
);

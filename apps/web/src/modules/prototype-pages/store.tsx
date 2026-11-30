// PROTOTYPE: in-memory state for every page; a reload resets it.
import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

export type ArchiveReason = "received" | "have" | "unwanted";
export const reasonLabel: Record<ArchiveReason, string> = {
  have: "Already have it",
  received: "Received",
  unwanted: "No longer wanted",
};
export const reasonForReserver = (owner: string, reason: ArchiveReason) =>
  ({
    have: `${owner} already has it`,
    received: `${owner} has received it`,
    unwanted: `${owner} no longer wants it`,
  })[reason];

export interface MyWish {
  id: string;
  title: string;
  price?: string;
  url?: string;
  note?: string;
  archived?: ArchiveReason;
}

export interface FriendWish {
  id: string;
  title: string;
  price?: string;
  url?: string;
  note?: string;
  reservedBy?: string;
  comment?: string;
  updatedSinceReserved?: boolean;
}

export interface Friend {
  id: string;
  name: string;
  wishlist: string;
  wishes: FriendWish[];
}

export type ReservedEntry =
  | { kind: "active"; friendId: string; wishId: string }
  | { kind: "archived"; friend: string; title: string; price?: string; reason: ArchiveReason }
  | { kind: "removed"; friend: string; title: string }
  | { kind: "wishlist-deleted"; friend: string; wishlist: string; titles: string[] };

const ME = "You";

const initialMine: MyWish[] = [
  { id: "1", note: "The pink one if possible", price: "€49.99", title: "Lego Botanical Bonsai", url: "https://lego.com" },
  { id: "2", price: "€289", title: "Le Creuset dutch oven, 24 cm", url: "https://lecreuset.fr" },
  { id: "3", note: "Anywhere near Lyon", title: "A day of climbing lessons" },
  { id: "4", price: "€169.99", title: "Kindle Paperwhite", url: "https://amazon.fr" },
  { archived: "received", id: "5", price: "€25", title: "Moka pot, 6 cups" },
  { archived: "unwanted", id: "6", title: "Running watch" },
];

const initialFriends: Friend[] = [
  {
    id: "alice",
    name: "Alice Martin",
    wishes: [
      { comment: "Going halves with Hugo", id: "a", price: "€35", reservedBy: ME, title: "Wool scarf, forest green", updatedSinceReserved: true },
      { comment: "", id: "b", price: "€12", reservedBy: "Bob", title: "The Overstory (paperback)" },
      { id: "d", note: "Over-ear, not in-ear", price: "€249", title: "Noise-cancelling headphones", url: "https://example.com" },
      { id: "e", price: "€90", title: "Pottery class for two" },
      { id: "f", title: "Plants for the balcony", note: "Anything that survives full sun" },
    ],
    wishlist: "Christmas 2026",
  },
  {
    id: "hugo",
    name: "Hugo Bernard",
    wishes: [
      { id: "c", price: "€39", reservedBy: ME, title: "Aeropress Go" },
      { id: "g", price: "€120", title: "Climbing shoes, size 42" },
    ],
    wishlist: "30th birthday",
  },
  { id: "chloe", name: "Chloé Petit", wishes: [], wishlist: "Wishlist" },
];

const initialReservedExtras: ReservedEntry[] = [
  { friend: "Alice Martin", kind: "archived", price: "€60", reason: "have", title: "Cast-iron pan" },
  { friend: "Hugo Bernard", kind: "removed", title: "Bike lights" },
  { friend: "Léa Roux", kind: "wishlist-deleted", titles: ["Yoga mat", "Tea sampler"], wishlist: "Housewarming" },
];

const useStoreState = () => {
  const [mine, setMine] = useState(initialMine);
  const [friends, setFriends] = useState(initialFriends);
  const [extras, setExtras] = useState(initialReservedExtras);
  const [inviteToken, setInviteToken] = useState("q8Ln2VtXr0aZ5kHm3Yc1Pw");

  const updateFriendWish = (friendId: string, wishId: string, change: Partial<FriendWish>) =>
    setFriends((all) =>
      all.map((f) => (f.id === friendId ? { ...f, wishes: f.wishes.map((w) => (w.id === wishId ? { ...w, ...change } : w)) } : f)),
    );

  return {
    addWish: (wish: Omit<MyWish, "id">) => setMine((all) => [{ ...wish, id: crypto.randomUUID() }, ...all]),
    archive: (id: string, reason: ArchiveReason) => setMine((all) => all.map((w) => (w.id === id ? { ...w, archived: reason } : w))),
    cancel: (friendId: string, wishId: string) => updateFriendWish(friendId, wishId, { comment: undefined, reservedBy: undefined, updatedSinceReserved: false }),
    deleteWish: (id: string) => setMine((all) => all.filter((w) => w.id !== id)),
    dismiss: (index: number) => setExtras((all) => all.filter((_, i) => i !== index)),
    editWish: (id: string, change: Partial<MyWish>) => setMine((all) => all.map((w) => (w.id === id ? { ...w, ...change } : w))),
    extras,
    friends,
    inviteToken,
    me: ME,
    mine,
    regenerate: () => setInviteToken(Math.random().toString(36).slice(2, 24)),
    removeFriend: (id: string) => setFriends((all) => all.filter((f) => f.id !== id)),
    reserve: (friendId: string, wishId: string, comment: string) => updateFriendWish(friendId, wishId, { comment, reservedBy: ME }),
    restore: (id: string) => setMine((all) => all.map((w) => (w.id === id ? { ...w, archived: undefined } : w))),
    setComment: (friendId: string, wishId: string, comment: string) => updateFriendWish(friendId, wishId, { comment }),
  };
};

type Store = ReturnType<typeof useStoreState>;
const StoreContext = createContext<Store | null>(null);

export const PrototypeStore = ({ children }: { children: ReactNode }) => (
  <StoreContext value={useStoreState()}>{children}</StoreContext>
);

export const useStore = (): Store => {
  const store = useContext(StoreContext);
  if (!store) throw new Error("PrototypeStore missing");
  return store;
};

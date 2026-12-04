import type { ReactNode } from "react";

import { m } from "@zenvie/i18n/messages";
import { ListCard } from "@zenvie/ui/list-card";

import { FriendWishCard } from "#/modules/friends/friend-wish-card.tsx";
import { Friends } from "#/modules/friends/friends-list.tsx";
import { SecretWishes } from "#/modules/friends/secret-wishes.tsx";
import {
  SAMPLE_CURRENCY,
  sampleFriends,
  sampleOwnedBoots,
  sampleOwnedWishes,
  sampleReservedBoots,
  sampleSecretWishes,
  sampleSecretWishTarget,
  sampleWishlist,
} from "#/modules/tour/tour-samples.ts";
import { WishCard } from "#/modules/wishlists/wish-card.tsx";
import type { WishActions } from "#/modules/wishlists/wish-card.tsx";
import { WishlistItem } from "#/modules/wishlists/wishlists-list.tsx";

// The scenes are inert: their menus never open, so no action ever runs.
const nothing = async () => {
  await Promise.resolve();
};

const NO_ACTIONS: WishActions = {
  archive: nothing,
  edit: nothing,
  remove: nothing,
};

/** A scene's frame: as wide as the column, a card of the app's surface. */
const Frame = ({ children }: { readonly children: ReactNode }) => (
  <div className="flex w-full max-w-sm flex-col gap-3 md:max-w-lg">
    {children}
  </div>
);

/** Slide 1: my Wishlist in the list of mine, and its Wishes. */
const WishlistsScene = () => (
  <Frame>
    <ListCard>
      <WishlistItem wishlist={sampleWishlist()} />
    </ListCard>
    <ul className="grid grid-cols-3 gap-2">
      {sampleOwnedWishes().map((wish) => (
        <WishCard
          actions={NO_ACTIONS}
          currency={SAMPLE_CURRENCY}
          key={wish.id}
          wish={wish}
        />
      ))}
    </ul>
  </Frame>
);

/** Slide 2: my Friends, and my Wishlist shown to two of them. */
const FriendsScene = () => (
  <Frame>
    <Friends friends={sampleFriends()} />
    <ListCard>
      <WishlistItem wishlist={sampleWishlist()} />
    </ListCard>
  </Frame>
);

/** Slide 3: a reserved Wish as a Friend sees it, and as I see it. */
const ReservationsScene = () => (
  <Frame>
    <div className="grid grid-cols-2 gap-3">
      <figure className="flex flex-col gap-2">
        <ul className="flex-1">
          <FriendWishCard
            currency={SAMPLE_CURRENCY}
            ownerName=""
            wish={sampleReservedBoots()}
          />
        </ul>
        <figcaption className="text-muted-foreground text-center text-xs">
          {m.tour_sample_friends_see()}
        </figcaption>
      </figure>
      <figure className="flex flex-col gap-2">
        <ul className="flex-1">
          <WishCard
            actions={NO_ACTIONS}
            currency={SAMPLE_CURRENCY}
            wish={sampleOwnedBoots()}
          />
        </ul>
        <figcaption className="text-muted-foreground text-center text-xs">
          {m.tour_sample_you_see()}
        </figcaption>
      </figure>
    </div>
  </Frame>
);

/** Slide 4: the Secret Wishes of a Friend's Wishlist, one of them mine. */
const SecretWishesScene = () => (
  <Frame>
    <SecretWishes
      target={sampleSecretWishTarget()}
      wishes={sampleSecretWishes()}
    />
  </Frame>
);

/** The scene of each slide: the app's own components, with sample data. */
export const TOUR_SCENES = {
  friends: FriendsScene,
  reservations: ReservationsScene,
  "secret-wishes": SecretWishesScene,
  wishlists: WishlistsScene,
} as const;

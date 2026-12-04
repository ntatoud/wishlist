import {
  BookOpenIcon,
  CameraIcon,
  CoffeeIcon,
  EyeOffIcon,
  FootprintsIcon,
  LinkIcon,
  LockIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { formatPrice } from "@zenvie/i18n/format";
import { m } from "@zenvie/i18n/messages";
import { Badge } from "@zenvie/ui/badge";

import { UserMark } from "#/modules/app/user-mark.tsx";

// The sample Wishes' prices, in minor units of `CURRENCY`.
const CURRENCY = "EUR";
const TEAPOT_PRICE = 4500;
const BOOTS_PRICE = 12_000;
const NOVEL_PRICE = 2200;

// Whole class names, so Tailwind finds them: the theme's marks, as a User's picture sits on.
const PICTURE_BACKGROUNDS = {
  "mark-1": "bg-(--mark-1)",
  "mark-2": "bg-(--mark-2)",
  "mark-3": "bg-(--mark-3)",
  "mark-4": "bg-(--mark-4)",
} as const;

/** A Wish card as the app draws it (`WishCardBody`), its picture a tinted icon, `badge` over it. */
const SampleWishCard = ({
  badge,
  className,
  icon: Icon,
  mark,
  price,
  title,
}: {
  readonly badge?: ReactNode;
  readonly className?: string;
  readonly icon: LucideIcon;
  readonly mark: keyof typeof PICTURE_BACKGROUNDS;
  readonly price: number | null;
  readonly title: string;
}) => (
  <div
    className={`bg-card relative flex w-30 shrink-0 flex-col overflow-hidden rounded-2xl border shadow-md sm:w-36 ${className ?? ""}`}
  >
    <span
      className={`text-foreground/70 flex aspect-4/3 items-center justify-center ${PICTURE_BACKGROUNDS[mark]}`}
    >
      <Icon className="size-9" strokeWidth={1.5} />
    </span>
    <span className="flex flex-col gap-1 p-3">
      <span className="line-clamp-2 text-sm leading-snug font-medium">
        {title}
      </span>
      {price !== null && (
        <span className="font-heading text-sm font-semibold tabular-nums">
          {formatPrice(price, CURRENCY)}
        </span>
      )}
    </span>
    {badge !== undefined && (
      <span className="absolute top-2 left-2 max-w-[calc(100%-1rem)]">
        {badge}
      </span>
    )}
  </div>
);

/** A sample Friend: their generated picture and name. */
const SampleFriend = ({
  circle,
  id,
  name,
}: {
  readonly circle?: string;
  readonly id: string;
  readonly name: string;
}) => (
  <li className="flex items-center gap-3 px-4 py-2.5">
    <UserMark className="size-9" pictureHash={null} userId={id} />
    <span className="flex-1 text-sm font-medium">{name}</span>
    {circle !== undefined && <Badge variant="outline">{circle}</Badge>}
  </li>
);

/** Slide 1: a Wishlist and its Wishes. */
const WishlistsScene = () => (
  <div className="flex flex-col items-center gap-4">
    <Badge className="text-sm shadow-sm">{m.tour_sample_wishlist()}</Badge>
    <div className="flex justify-center">
      <SampleWishCard
        className="translate-y-3 -rotate-6"
        icon={CoffeeIcon}
        mark="mark-1"
        price={TEAPOT_PRICE}
        title={m.tour_sample_wish_teapot()}
      />
      <SampleWishCard
        className="z-10 -mx-3"
        icon={FootprintsIcon}
        mark="mark-2"
        price={BOOTS_PRICE}
        title={m.tour_sample_wish_boots()}
      />
      <SampleWishCard
        className="translate-y-3 rotate-6"
        icon={BookOpenIcon}
        mark="mark-3"
        price={NOVEL_PRICE}
        title={m.tour_sample_wish_novel()}
      />
    </div>
  </div>
);

/** Slide 2: the Invite link, Friends, and a Wishlist shown to one Circle. */
const FriendsScene = () => (
  <div className="flex w-full max-w-xs flex-col gap-3">
    <div className="bg-card text-muted-foreground flex items-center gap-2 rounded-full border px-4 py-2 text-xs shadow-sm">
      <LinkIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">{m.tour_sample_invite_link()}</span>
    </div>
    <ul className="bg-card divide-y rounded-2xl border shadow-md">
      <SampleFriend
        circle={m.tour_sample_circle()}
        id="tour-sample-lea"
        name={m.tour_sample_friend_lea()}
      />
      <SampleFriend
        circle={m.tour_sample_circle()}
        id="tour-sample-tom"
        name={m.tour_sample_friend_tom()}
      />
      <SampleFriend id="tour-sample-ines" name={m.tour_sample_friend_ines()} />
    </ul>
    <div className="text-muted-foreground flex items-center justify-center gap-1.5 text-xs">
      <LockIcon aria-hidden className="size-3.5" />
      {m.tour_sample_audience({
        circle: m.tour_sample_circle(),
        wishlist: m.tour_sample_wishlist(),
      })}
    </div>
  </div>
);

/** Slide 3: what a Friend sees of a reserved Wish, and what you see of it. */
const ReservationsScene = () => (
  <div className="flex items-start justify-center gap-4">
    <figure className="flex flex-col items-center gap-2">
      <SampleWishCard
        badge={
          <Badge className="bg-card shadow-sm" variant="outline">
            <span className="truncate">
              {m.friends_wish_reserved_by({ name: m.tour_sample_friend_lea() })}
            </span>
          </Badge>
        }
        className="-rotate-3"
        icon={FootprintsIcon}
        mark="mark-2"
        price={BOOTS_PRICE}
        title={m.tour_sample_wish_boots()}
      />
      <figcaption className="text-muted-foreground text-xs">
        {m.tour_sample_friends_see()}
      </figcaption>
    </figure>
    <figure className="flex flex-col items-center gap-2">
      <SampleWishCard
        className="rotate-3"
        icon={FootprintsIcon}
        mark="mark-2"
        price={BOOTS_PRICE}
        title={m.tour_sample_wish_boots()}
      />
      <figcaption className="text-muted-foreground text-xs">
        {m.tour_sample_you_see()}
      </figcaption>
    </figure>
  </div>
);

/** Slide 4: a Secret Wish on a Friend's Wishlist, and who added it. */
const SecretWishesScene = () => (
  <div className="flex flex-col items-center gap-4">
    <Badge className="text-sm shadow-sm" variant="outline">
      {m.tour_sample_friend_wishlist({ name: m.tour_sample_friend_tom() })}
    </Badge>
    <div className="flex justify-center">
      <SampleWishCard
        className="translate-y-3 -rotate-6 opacity-70"
        icon={CoffeeIcon}
        mark="mark-1"
        price={TEAPOT_PRICE}
        title={m.tour_sample_wish_teapot()}
      />
      <SampleWishCard
        badge={
          <Badge className="shadow-sm">
            <EyeOffIcon aria-hidden />
            <span className="truncate">
              {m.friends_secret_wish_added_by_you()}
            </span>
          </Badge>
        }
        className="border-primary z-10 -ml-3 border-2 border-dashed"
        icon={CameraIcon}
        mark="mark-4"
        price={null}
        title={m.tour_sample_wish_camera()}
      />
    </div>
  </div>
);

/** The scene of each slide: the app as it will look, with sample data. */
export const TOUR_SCENES = {
  friends: FriendsScene,
  reservations: ReservationsScene,
  "secret-wishes": SecretWishesScene,
  wishlists: WishlistsScene,
} as const;

import {
  EllipsisIcon,
  EyeOffIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useId } from "react";

import type { FriendSecretWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { m } from "@wishlist/i18n/messages";
import { useAlertDialogController } from "@wishlist/ui/alert-dialog";
import { Button, buttonVariants } from "@wishlist/ui/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@wishlist/ui/menu";
import { useResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { DeleteSecretWishDialog } from "#/modules/friends/delete-secret-wish-dialog.tsx";
import { FriendWishCard } from "#/modules/friends/friend-wish-card.tsx";
import { SecretWishDialog } from "#/modules/friends/secret-wish-dialog.tsx";
import type { SecretWishTarget } from "#/modules/friends/secret-wish-dialog.tsx";

type SecretWish = typeof FriendSecretWish.Type;

/** Who added the Secret Wish, the caller named "you". */
const AddedBy = ({ wish }: { readonly wish: SecretWish }) => (
  <span className="text-muted-foreground truncate text-xs">
    {wish.isMine
      ? m.friends_secret_wish_added_by_you()
      : m.friends_secret_wish_added_by({ name: wish.addedBy.displayName })}
  </span>
);

/** The menu of a Secret Wish I added: edit it, or delete it. */
const MySecretWishMenu = ({
  target,
  wish,
}: {
  readonly target: SecretWishTarget;
  readonly wish: SecretWish;
}) => {
  // Each item opens its dialog, rendered outside the menu, through the
  // dialog's controller (ui-sdk: "Opening from a Menu Item").
  const edit = useResponsiveDialogController();
  const remove = useAlertDialogController();

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <button
              aria-label={m.friends_secret_wish_menu()}
              className={buttonVariants({
                className: "absolute top-2 right-2 z-10 shadow-sm",
                size: "icon-sm",
                variant: "secondary",
              })}
              type="button"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={async () => await edit.open()}>
            <PencilIcon aria-hidden />
            {m.wishes_edit()}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={async () => await remove.open()}>
            <Trash2Icon aria-hidden />
            {m.wishes_delete()}
          </MenuItem>
        </MenuContent>
      </Menu>
      <SecretWishDialog controller={edit} target={target} wish={wish} />
      <DeleteSecretWishDialog
        controller={remove}
        ownerName={target.ownerName}
        wish={wish}
      />
    </>
  );
};

/**
 * The Secret Wishes Friends added to a Friend's Wishlist, below its Owner's
 * Wishes: each with who added it and its Reservation, a menu to edit or
 * delete on mine, and a button to add one.
 */
export const SecretWishes = ({
  target,
  wishes,
}: {
  readonly target: SecretWishTarget;
  readonly wishes: readonly SecretWish[];
}) => {
  const headingId = useId();
  const add = useResponsiveDialogController();
  const name = target.ownerName;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-heading text-base font-semibold" id={headingId}>
            {m.friends_secret_wishes_title()}
          </h2>
          <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <EyeOffIcon aria-hidden className="size-4 shrink-0" />
            {m.friends_secret_wishes_hidden({ name })}
          </p>
        </div>
        <Button
          aria-label={m.friends_secret_wish_add()}
          onClick={async () => {
            await add.open();
          }}
          size="sm"
          variant="secondary"
        >
          <PlusIcon aria-hidden />
          {m.friends_secret_wish_add_short()}
        </Button>
      </div>
      {wishes.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          {m.friends_secret_wishes_none({ name })}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {wishes.map((wish) => (
            <FriendWishCard
              actions={
                wish.isMine && <MySecretWishMenu target={target} wish={wish} />
              }
              byline={<AddedBy wish={wish} />}
              currency={target.currency}
              key={wish.id}
              ownerName={name}
              wish={wish}
            />
          ))}
        </ul>
      )}
      <SecretWishDialog controller={add} target={target} wish={null} />
    </section>
  );
};

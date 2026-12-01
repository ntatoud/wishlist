import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import type { FriendWish } from "@wishlist/contracts/wishlists/friend-wishlist";
import { ReservationComment } from "@wishlist/contracts/wishlists/reservation";
import {
  optionalText,
  orSubmitFailed,
  schemaFormOptions,
  useAppForm,
} from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import {
  isStaleRefusal,
  refetchFriendWishlists,
  staleRefusalMessage,
} from "#/modules/friends/friend-wishes.ts";
import type { StaleRefusal } from "#/modules/friends/friend-wishes.ts";

const ReservationForm = Schema.Struct({
  comment: optionalText(ReservationComment),
});

const decode = Schema.decodeSync(ReservationForm);

const valuesOf = (wish: FriendWish) => ({
  comment: wish.reservation?.comment ?? "",
});

/**
 * The comment of a Reservation, in a dialog, or a sheet on a phone: it
 * reserves `wish` while nobody has, and edits the caller's comment otherwise.
 * Refused because the page is out of date, it closes, and the Wishlist is
 * read again.
 */
export const ReservationDialog = ({
  controller,
  ownerName,
  wish,
}: {
  readonly controller: ResponsiveDialogController;
  readonly ownerName: string;
  readonly wish: FriendWish;
}) => {
  const onStaleRefusal = async (
    refusal: StaleRefusal,
    context: Parameters<typeof refetchFriendWishlists>[0]
  ) => {
    controller.close();
    toast.error(staleRefusalMessage(refusal));
    await refetchFriendWishlists(context);
  };

  const reserve = useMutation(
    api.wishlists.reserveWish.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isStaleRefusal(error)) {
          await onStaleRefusal(error, context);
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        toast.success(m.friends_wish_reserved_toast());
        await refetchFriendWishlists(context);
      },
    })
  );

  const edit = useMutation(
    api.wishlists.editReservation.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isStaleRefusal(error)) {
          await onStaleRefusal(error, context);
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchFriendWishlists(context);
      },
    })
  );

  const form = useAppForm({
    ...schemaFormOptions(ReservationForm, valuesOf(wish)),
    onSubmit: async ({ value }) => {
      const request = { params: { id: wish.id }, payload: decode(value) };

      await (wish.reservation === null
        ? orSubmitFailed(
            reserve.mutateAsync(request),
            m.friends_wish_reserve_failed()
          )
        : orSubmitFailed(
            edit.mutateAsync(request),
            m.friends_wish_edit_comment_failed()
          ));
      controller.close();
    },
  });

  const words =
    wish.reservation === null
      ? {
          submit: m.friends_wish_reserve(),
          title: m.friends_wish_reserve_title({ title: wish.title }),
        }
      : {
          submit: m.friends_wish_edit_comment_submit(),
          title: m.friends_wish_edit_comment_title({ title: wish.title }),
        };

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the comment as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset(valuesOf(wish));
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{words.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {m.friends_wish_reserve_description({ name: ownerName })}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="comment">
              {(field) => (
                <field.Root>
                  <field.Label>{m.friends_wish_comment_label()}</field.Label>
                  <field.Textarea
                    placeholder={m.friends_wish_comment_placeholder()}
                  />
                </field.Root>
              )}
            </form.AppField>
            <ResponsiveDialogFooter>
              <form.SubmitButton>{words.submit}</form.SubmitButton>
            </ResponsiveDialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

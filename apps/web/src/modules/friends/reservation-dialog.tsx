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
  refetchReservations,
  settleStaleRefusal,
} from "#/modules/friends/friend-wishes.ts";
import type { StaleRefusal } from "#/modules/friends/friend-wishes.ts";

const ReservationForm = Schema.Struct({
  comment: optionalText(ReservationComment),
});

const decode = Schema.decodeSync(ReservationForm);

/** What the dialog needs of a Wish: a Friend's, or one of my Reservations. */
type ReservableWish = Pick<FriendWish, "id" | "title"> & {
  readonly reservation: { readonly comment: string | null } | null;
};

const valuesOf = (wish: ReservableWish) => ({
  comment: wish.reservation?.comment ?? "",
});

const useReservationMutations = (controller: ResponsiveDialogController) => {
  const onStaleRefusal = async (
    refusal: StaleRefusal,
    context: Parameters<typeof refetchReservations>[0]
  ) => {
    controller.close();
    await settleStaleRefusal(refusal, context);
  };

  // fallow-ignore-start code-duplication -- one `onError` per mutation: a shared one would type its error, variables and result as unknown
  const reserve = useMutation(
    api.wishlists.reserveWish.mutationOptions({
      onError: async (error, _variables, _onMutateResult, context) => {
        if (isStaleRefusal(error)) {
          await onStaleRefusal(error, context);
        }
      },
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        toast.success(m.friends_wish_reserved_toast());
        await refetchReservations(context);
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
        await refetchReservations(context);
      },
    })
  );
  // fallow-ignore-end code-duplication

  return { edit, reserve };
};

const useReservationForm = (
  wish: ReservableWish,
  controller: ResponsiveDialogController
) => {
  const { edit, reserve } = useReservationMutations(controller);

  return useAppForm({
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
};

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
  readonly wish: ReservableWish;
}) => {
  const form = useReservationForm(wish, controller);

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
            <form.Errors />
            <ResponsiveDialogFooter>
              <form.SubmitButton>{words.submit}</form.SubmitButton>
            </ResponsiveDialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

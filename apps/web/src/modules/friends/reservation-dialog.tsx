import { useQueryClient } from "@tanstack/react-query";
import { Effect, Schema } from "effect";

import type { FriendWish } from "@zenvie/contracts/wishlists/friend-wishlist";
import { ReservationComment } from "@zenvie/contracts/wishlists/reservation";
import {
  optionalText,
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@zenvie/form";
import { m } from "@zenvie/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@zenvie/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@zenvie/ui/responsive-dialog";
import { toast } from "@zenvie/ui/toast";

import { api } from "#/lib/api.ts";
import {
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

/** The request of either submit: the Wish, and the comment. */
interface ReservationRequest {
  readonly params: { readonly id: string };
  readonly payload: typeof ReservationForm.Type;
}

const useReservationRequests = (controller: ResponsiveDialogController) => {
  const client = useQueryClient();

  // Refused because the page is out of date: the dialog closes, a toast says
  // why, and the Wishlist is read again.
  const settleStale = (refusal: StaleRefusal) =>
    Effect.promise(async () => {
      controller.close();
      await settleStaleRefusal(refusal, { client });
    });

  const refetch = Effect.promise(async () => {
    await refetchReservations({ client });
  });

  const reserve = (request: ReservationRequest) =>
    api.wishlists.reserveWish.effect(request).pipe(
      Effect.tap(() => {
        toast.success(m.friends_wish_reserved_toast());

        return refetch;
      }),
      Effect.tapErrorTag(
        ["WishAlreadyReserved", "WishArchived", "WishNotFound"],
        settleStale
      ),
      Effect.mapError(
        (cause) =>
          new SubmitFailedError(m.friends_wish_reserve_failed(), { cause })
      )
    );

  const edit = (request: ReservationRequest) =>
    api.wishlists.editReservation.effect(request).pipe(
      Effect.tap(() => refetch),
      Effect.tapErrorTag(["ReservationNotFound", "WishNotFound"], settleStale),
      Effect.mapError(
        (cause) =>
          new SubmitFailedError(m.friends_wish_edit_comment_failed(), {
            cause,
          })
      )
    );

  return { edit, reserve };
};

const useReservationForm = (
  wish: ReservableWish,
  controller: ResponsiveDialogController
) => {
  const { edit, reserve } = useReservationRequests(controller);

  return useAppForm({
    ...schemaFormOptions(ReservationForm, valuesOf(wish)),
    onSubmit: async ({ value }) => {
      const request = { params: { id: wish.id }, payload: decode(value) };

      await Effect.runPromise(
        wish.reservation === null ? reserve(request) : edit(request)
      );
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
            <form.DialogFooter>
              <form.SubmitButton>{words.submit}</form.SubmitButton>
            </form.DialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

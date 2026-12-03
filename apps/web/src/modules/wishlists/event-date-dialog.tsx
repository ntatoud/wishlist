import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { EventDate } from "@wishlist/contracts/wishlists/wishlist";
import { optionalText } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { TextField } from "#/modules/app/text-field.tsx";
import { useWishlistEditForm } from "#/modules/wishlists/use-wishlist-edit-form.ts";
import type { WishlistEditDialogProps } from "#/modules/wishlists/use-wishlist-edit-form.ts";

// A blank field clears the date, as the Remove button does.
const EventDateForm = Schema.Struct({ eventDate: optionalText(EventDate) });

/**
 * A form to set, change or clear the event date of the Wishlist, with the
 * browser's date picker, in a dialog, or a sheet on a phone.
 */
export const EventDateDialog = ({
  wishlist,
  controller,
}: WishlistEditDialogProps) => {
  const setEventDate = useMutation(
    api.wishlists.setEventDate.mutationOptions()
  );

  const form = useWishlistEditForm({
    controller,
    failed: m.wishlists_event_date_failed(),
    save: async (payload) =>
      await setEventDate.mutateAsync({ params: { id: wishlist.id }, payload }),
    schema: EventDateForm,
    values: { eventDate: wishlist.eventDate ?? "" },
  });

  const clear = async () => {
    form.setFieldValue("eventDate", "");
    await form.handleSubmit();
  };

  const clearButton =
    wishlist.eventDate === null ? null : (
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button
            disabled={isSubmitting}
            onClick={clear}
            type="button"
            variant="outline"
          >
            {m.wishlists_event_date_clear()}
          </Button>
        )}
      </form.Subscribe>
    );

  return (
    <EditDialog
      actions={clearButton}
      controller={controller}
      form={form}
      submit={m.wishlists_event_date_save()}
      title={m.wishlists_event_date_title()}
    >
      <form.AppField name="eventDate">
        {(field) => (
          <TextField
            field={field}
            label={m.wishlists_event_date()}
            type="date"
          />
        )}
      </form.AppField>
    </EditDialog>
  );
};

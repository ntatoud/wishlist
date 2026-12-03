import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { EventDate } from "@wishlist/contracts/wishlists/wishlist";
import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { optionalText } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import { useEditForm } from "#/modules/app/use-edit-form.ts";
import { refetchWishlists } from "#/modules/wishlists/wishlist-mutations.ts";

// A blank field clears the date, as the Remove button does.
const EventDateForm = Schema.Struct({ eventDate: optionalText(EventDate) });

/**
 * A form to set, change or clear the event date of the Wishlist, with the
 * browser's date picker, in a dialog, or a sheet on a phone.
 */
export const EventDateDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController;
}) => {
  const setEventDate = useMutation(
    api.wishlists.setEventDate.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishlists(context);
      },
    })
  );

  const values = { eventDate: wishlist.eventDate ?? "" };

  const form = useEditForm({
    controller,
    failed: m.wishlists_event_date_failed(),
    save: async (payload) =>
      await setEventDate.mutateAsync({ params: { id: wishlist.id }, payload }),
    schema: EventDateForm,
    values,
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
      values={values}
    >
      <form.AppField name="eventDate">
        {(field) => (
          <field.Root>
            <field.Label>{m.wishlists_event_date()}</field.Label>
            <field.Text type="date" />
          </field.Root>
        )}
      </form.AppField>
    </EditDialog>
  );
};

import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";
import { EditDialog } from "#/modules/app/edit-dialog.tsx";
import {
  AudienceDraft,
  audienceOf,
  draftOf,
  namesSomebody,
} from "#/modules/wishlists/audience-draft.ts";
import { AudienceFields } from "#/modules/wishlists/audience-fields.tsx";
import { useWishlistEditForm } from "#/modules/wishlists/use-wishlist-edit-form.ts";
import type { WishlistEditDialogProps } from "#/modules/wishlists/use-wishlist-edit-form.ts";

const AudienceForm = Schema.Struct({ audience: AudienceDraft }).check(
  namesSomebody
);

/**
 * Who sees the Wishlist, to change: All Friends, Only me, or the Circles and
 * Friends of a Some, in a dialog, or a sheet on a phone.
 */
export const AudienceDialog = ({
  wishlist,
  controller,
}: WishlistEditDialogProps) => {
  const setAudience = useMutation(api.wishlists.setAudience.mutationOptions());

  const form = useWishlistEditForm({
    controller,
    failed: m.wishlists_audience_failed(),
    save: async ({ audience }) =>
      await setAudience.mutateAsync({
        params: { id: wishlist.id },
        payload: { audience: audienceOf(audience) },
      }),
    schema: AudienceForm,
    values: { audience: draftOf(wishlist.audience) },
  });

  return (
    <EditDialog
      controller={controller}
      description={m.wishlists_audience_description()}
      form={form}
      submit={m.wishlists_audience_save()}
      title={m.wishlists_audience_label()}
    >
      <AudienceFields fields="audience" form={form} />
    </EditDialog>
  );
};

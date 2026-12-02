import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";

import type { Wishlist } from "@wishlist/contracts/wishlists/wishlist";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import { api } from "#/lib/api.ts";
import {
  AudienceDraft,
  audienceOf,
  draftOf,
  namesSomebody,
} from "#/modules/wishlists/audience-draft.ts";
import { AudienceFields } from "#/modules/wishlists/audience-fields.tsx";
import { refetchWishlists } from "#/modules/wishlists/wishlist-mutations.ts";

const AudienceForm = Schema.Struct({ audience: AudienceDraft }).check(
  namesSomebody
);

const decode = Schema.decodeSync(AudienceForm);

const valuesOf = (wishlist: Wishlist) => ({
  audience: draftOf(wishlist.audience),
});

const useAudienceForm = (
  wishlist: Wishlist,
  controller: ResponsiveDialogController
) => {
  const setAudience = useMutation(
    api.wishlists.setAudience.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, context) => {
        await refetchWishlists(context);
      },
    })
  );

  return useAppForm({
    ...schemaFormOptions(AudienceForm, valuesOf(wishlist)),
    onSubmit: async ({ value }) => {
      await orSubmitFailed(
        setAudience.mutateAsync({
          params: { id: wishlist.id },
          payload: { audience: audienceOf(decode(value).audience) },
        }),
        m.wishlists_audience_failed()
      );
      controller.close();
    },
  });
};

/**
 * Who sees the Wishlist, to change: All Friends, Only me, or the Circles and
 * Friends of a Some, in a dialog, or a sheet on a phone.
 */
export const AudienceDialog = ({
  wishlist,
  controller,
}: {
  readonly wishlist: Wishlist;
  readonly controller: ResponsiveDialogController;
}) => {
  const form = useAudienceForm(wishlist, controller);

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the Wishlist as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset(valuesOf(wishlist));
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {m.wishlists_audience_label()}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {m.wishlists_audience_description()}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <AudienceFields fields="audience" form={form} />
            <form.DialogFooter>
              <form.SubmitButton>
                {m.wishlists_audience_save()}
              </form.SubmitButton>
            </form.DialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

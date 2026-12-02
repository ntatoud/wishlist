import { Schema } from "effect";

import type { WishInput } from "@wishlist/contracts/wishlists/wish";
import { schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

import {
  wishFormSchema,
  wishFormValues,
} from "#/modules/wishlists/wish-form.ts";
import type { WishContent } from "#/modules/wishlists/wish-form.ts";

/** Whether the Friend adding a Secret Wish gives it, or leaves it free. */
const Giving = Schema.Literals(["give", "inform"]);

const [GIVE, INFORM] = Giving.literals;

const formSchema = (currency: string) =>
  Schema.Struct({ ...wishFormSchema(currency).fields, giving: Giving });

const formValues = (wish: WishContent | null, currency: string) => ({
  ...wishFormValues(wish, currency),
  giving: GIVE,
});

/** What the form submits: a Wish's fields, and whether the caller gives it. */
export interface WishSubmission {
  readonly giving: boolean;
  readonly payload: typeof WishInput.Type;
}

/** The words of the dialog, which say what it adds or edits. */
interface WishFormWords {
  readonly description?: string;
  readonly submit: string;
  readonly title: string;
}

const useWishForm = ({
  currency,
  onSubmit,
  wish,
}: {
  readonly currency: string;
  readonly onSubmit: (submission: WishSubmission) => Promise<void>;
  readonly wish: WishContent | null;
}) => {
  const schema = formSchema(currency);
  const decode = Schema.decodeSync(schema);

  return useAppForm({
    ...schemaFormOptions(schema, formValues(wish, currency)),
    onSubmit: async ({ value }) => {
      const { giving, ...payload } = decode(value);

      await onSubmit({ giving: giving === GIVE, payload });
    },
  });
};

/**
 * The form of a Wish, in a dialog, or a sheet on a phone: empty when `wish`
 * is `null`, `wish` otherwise. With `offerGiving`, it ends with the choice of
 * a Friend adding a Secret Wish: "I'm giving it" (the default) or "Just so
 * you know". `onSubmit` sends it, and rejects as `orSubmitFailed` says.
 */
export const WishFormDialog = ({
  controller,
  currency,
  offerGiving,
  onSubmit,
  wish,
  words,
}: {
  readonly controller: ResponsiveDialogController;
  readonly currency: string;
  readonly offerGiving: boolean;
  readonly onSubmit: (submission: WishSubmission) => Promise<void>;
  readonly wish: WishContent | null;
  readonly words: WishFormWords;
}) => {
  const form = useWishForm({
    currency,
    onSubmit: async (submission) => {
      await onSubmit(submission);
      controller.close();
    },
    wish,
  });

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the Wish as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset(formValues(wish, currency));
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{words.title}</ResponsiveDialogTitle>
          {words.description !== undefined && (
            <ResponsiveDialogDescription>
              {words.description}
            </ResponsiveDialogDescription>
          )}
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="title">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishes_title_label()}</field.Label>
                  <field.Text placeholder={m.wishes_title_placeholder()} />
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="url">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishes_url_label()}</field.Label>
                  <field.Text
                    placeholder={m.wishes_url_placeholder()}
                    type="url"
                  />
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="imageUrl">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishes_image_label()}</field.Label>
                  <field.Text
                    placeholder={m.wishes_url_placeholder()}
                    type="url"
                  />
                  <field.Description>
                    {m.wishes_image_description()}
                  </field.Description>
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="price">
              {(field) => (
                <field.Root>
                  <field.Label>
                    {m.wishes_price_label({ currency })}
                  </field.Label>
                  <field.Text inputMode="decimal" />
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="note">
              {(field) => (
                <field.Root>
                  <field.Label>{m.wishes_note_label()}</field.Label>
                  <field.Textarea placeholder={m.wishes_note_placeholder()} />
                </field.Root>
              )}
            </form.AppField>
            {offerGiving && (
              <form.AppField name="giving">
                {(field) => (
                  <field.Root>
                    <field.Label>
                      {m.friends_secret_wish_giving_label()}
                    </field.Label>
                    <field.Segmented
                      options={[
                        {
                          label: m.friends_secret_wish_giving(),
                          value: GIVE,
                        },
                        {
                          label: m.friends_secret_wish_informing(),
                          value: INFORM,
                        },
                      ]}
                    />
                    <field.Description>
                      {m.friends_secret_wish_giving_description()}
                    </field.Description>
                  </field.Root>
                )}
              </form.AppField>
            )}
            <form.DialogFooter>
              <form.SubmitButton>{words.submit}</form.SubmitButton>
            </form.DialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

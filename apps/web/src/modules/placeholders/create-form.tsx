import { useMutation } from "@tanstack/react-query";
import { Equal, Schema } from "effect";

import { NewPlaceholder } from "@wishlist/contracts/placeholders/placeholder";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";

import { api } from "#/lib/api.ts";

const PlaceholderDraft = Schema.Struct({
  label: Schema.Trim.pipe(Schema.decodeTo(NewPlaceholder.fields.label)),
});

const decodePlaceholderDraft = Schema.decodeSync(PlaceholderDraft);
const emptyPlaceholderDraft: typeof PlaceholderDraft.Encoded = { label: "" };

export const CreateForm = () => {
  const create = useMutation(
    api.placeholders.create.mutationOptions({
      onSuccess: async (_data, _variables, _onMutateResult, { client }) => {
        await client.invalidateQueries({
          queryKey: api.placeholders.list.key(),
        });
      },
    })
  );

  const form = useAppForm({
    ...schemaFormOptions(PlaceholderDraft, emptyPlaceholderDraft),
    onSubmit: async ({ value, formApi }) => {
      await orSubmitFailed(
        create.mutateAsync({ payload: decodePlaceholderDraft(value) }),
        m.placeholders_add_failed()
      );

      // What was typed meanwhile becomes the value, not the new default.
      const next = Equal.equals(formApi.state.values, value)
        ? emptyPlaceholderDraft
        : formApi.state.values;

      formApi.reset(next, { keepDefaultValues: true });
    },
  });

  return (
    <form.AppForm>
      <form.Root className="flex flex-col gap-2">
        <div className="flex items-start gap-2">
          <form.AppField name="label">
            {(field) => (
              <field.Root className="flex-1">
                <field.Label className="sr-only">
                  {m.placeholders_label()}
                </field.Label>
                <field.Text placeholder={m.placeholders_new()} />
              </field.Root>
            )}
          </form.AppField>
          <form.SubmitButton>{m.placeholders_add()}</form.SubmitButton>
        </div>
        {/* The list is not announced when it changes, so a screen reader hears the success here. */}
        <output className="sr-only">
          {create.isSuccess &&
            m.placeholders_added({ label: create.data.label })}
        </output>
      </form.Root>
    </form.AppForm>
  );
};

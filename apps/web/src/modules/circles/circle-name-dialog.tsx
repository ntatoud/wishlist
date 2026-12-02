import { Effect, Schema } from "effect";

import type { Circle } from "@wishlist/contracts/circles/circle";
import {
  CircleInput,
  CircleLimitReached,
  CircleNameTaken,
  CircleNotFound,
  MAX_CIRCLES,
} from "@wishlist/contracts/circles/circle";
import {
  FieldRefusedError,
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

const decodeCircleInput = Schema.decodeSync(CircleInput);

const isNameTaken = Schema.is(CircleNameTaken);

const isLimitReached = Schema.is(CircleLimitReached);

const isNotFound = Schema.is(CircleNotFound);

/** What the server's refusal says on the name field, when it is about the name. */
const nameRefusalOf = (
  error: typeof CircleNameTaken.Type | typeof CircleLimitReached.Type
): string =>
  isNameTaken(error)
    ? m.circles_name_taken()
    : m.circles_limit_reached({ limit: MAX_CIRCLES });

/**
 * A form for a Circle's name, in a dialog, or a sheet on a phone: `save`
 * sends it, and `failed` is what any refusal not about the name says.
 */
export const CircleNameDialog = ({
  controller,
  failed,
  initialName,
  save,
  submitLabel,
  title,
}: {
  readonly controller: ResponsiveDialogController;
  readonly failed: string;
  readonly initialName: string;
  readonly save: (input: typeof CircleInput.Type) => Promise<Circle>;
  readonly submitLabel: string;
  readonly title: string;
}) => {
  const form = useAppForm({
    ...schemaFormOptions(CircleInput, { name: initialName }),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) => {
            if (isNameTaken(error) || isLimitReached(error)) {
              return new FieldRefusedError("name", nameRefusalOf(error), {
                cause: error,
              });
            }

            return new SubmitFailedError(
              isNotFound(error) ? m.circles_gone() : failed,
              { cause: error }
            );
          },
          try: async () => await save(decodeCircleInput(value)),
        })
      );
      controller.close();
    },
  });

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from the name as it is now.
      onOpenChange={(open) => {
        if (open) {
          form.reset({ name: initialName });
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="name">
              {(field) => (
                <field.Root>
                  <field.Label>{m.circles_name_label()}</field.Label>
                  <field.Text placeholder={m.circles_name_placeholder()} />
                </field.Root>
              )}
            </form.AppField>
            <form.Errors />
            <ResponsiveDialogFooter>
              <form.SubmitButton>{submitLabel}</form.SubmitButton>
            </ResponsiveDialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

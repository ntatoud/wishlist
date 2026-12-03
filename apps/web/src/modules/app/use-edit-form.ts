import { Effect, Schema } from "effect";

import {
  FieldRefusedError,
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";

export interface EditFormOptions<Values, Decoded, Saved> {
  /** The dialog the form is in, closed once the save succeeds. */
  readonly controller: ResponsiveDialogController;
  /** What the form shows: the value as it is now. */
  readonly values: Values;
  readonly schema: Schema.Codec<Decoded, Values>;
  /** Sends the decoded values. */
  readonly save: (decoded: Decoded) => Promise<Saved>;
  /**
   * Why the submit failed, when `save` rejects; a `FieldRefusedError` from
   * `save` is shown on its field instead.
   */
  readonly failed: string;
  /** Runs once the dialog is closed, with what `save` answered. */
  readonly onSaved?: (saved: Saved) => Promise<void>;
}

/**
 * The form of a dialog that edits one thing: it saves the decoded values,
 * then closes the dialog. Render it in an `EditDialog`.
 */
export const useEditForm = <Values, Decoded, Saved>({
  controller,
  failed,
  onSaved,
  save,
  schema,
  values,
}: EditFormOptions<Values, Decoded, Saved>) => {
  const decode = Schema.decodeSync(schema);

  return useAppForm({
    ...schemaFormOptions(schema, values),
    onSubmit: async ({ value }) => {
      const saved = await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) =>
            error instanceof FieldRefusedError
              ? error
              : new SubmitFailedError(failed, { cause: error }),
          try: async () => await save(decode(value)),
        })
      );

      controller.close();
      await onSaved?.(saved);
    },
  });
};

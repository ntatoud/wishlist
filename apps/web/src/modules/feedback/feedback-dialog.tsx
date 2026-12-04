import { useMutation } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { DateTime, Effect, Schema } from "effect";

import {
  FeedbackKind,
  FeedbackLimitReached,
  FeedbackText,
} from "@wishlist/contracts/feedback/feedback";
import {
  schemaFormOptions,
  SubmitFailedError,
  useAppForm,
} from "@wishlist/form";
import { formatDateTime } from "@wishlist/i18n/format";
import { m } from "@wishlist/i18n/messages";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@wishlist/ui/responsive-dialog";
import type { ResponsiveDialogController } from "@wishlist/ui/responsive-dialog";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { feedbackContext } from "#/modules/feedback/feedback-context.ts";

/** What the User writes; the context is read when they send it. */
const FeedbackForm = Schema.Struct({ kind: FeedbackKind, text: FeedbackText });

const decodeFeedbackForm = Schema.decodeSync(FeedbackForm);

const emptyFeedback: typeof FeedbackForm.Encoded = { kind: "bug", text: "" };

const isLimitReached = Schema.is(FeedbackLimitReached);

const kinds = () => [
  { label: m.feedback_kind_bug(), value: "bug" },
  { label: m.feedback_kind_idea(), value: "idea" },
  { label: m.feedback_kind_other(), value: "other" },
];

const useFeedbackForm = (controller: ResponsiveDialogController) => {
  // The pattern of the page under the dialog, as `/wishlists/$id`.
  const route = useRouterState({
    select: (state) => state.matches.at(-1)?.fullPath ?? "/",
  });

  const send = useMutation(api.feedback.send.mutationOptions());

  return useAppForm({
    ...schemaFormOptions(FeedbackForm, emptyFeedback),
    onSubmit: async ({ value }) => {
      await Effect.runPromise(
        Effect.tryPromise({
          // Past the limit, it says when the User can send again.
          catch: (error) =>
            new SubmitFailedError(
              isLimitReached(error)
                ? m.feedback_limit_reached({
                    retryAt: formatDateTime(DateTime.toDateUtc(error.retryAt)),
                  })
                : m.feedback_failed(),
              { cause: error }
            ),
          try: async () => {
            await send.mutateAsync({
              payload: {
                ...decodeFeedbackForm(value),
                context: feedbackContext(route),
              },
            });
          },
        })
      );
      toast.success(m.feedback_sent());
      controller.close();
    },
  });
};

/**
 * A Feedback to send, in a dialog, or a sheet on a phone: its kind, its text,
 * and the warning that it becomes a public issue.
 */
export const FeedbackDialog = ({
  controller,
}: {
  readonly controller: ResponsiveDialogController;
}) => {
  const form = useFeedbackForm(controller);

  return (
    <ResponsiveDialog
      controller={controller}
      // Mounted while closed: each open starts from an empty Feedback.
      onOpenChange={(open) => {
        if (open) {
          form.reset(emptyFeedback);
        }
      }}
    >
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{m.feedback_title()}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <form.AppForm>
          <form.Root className="flex flex-col gap-6">
            <form.AppField name="kind">
              {(field) => (
                <field.Root>
                  <field.Label>{m.feedback_kind_label()}</field.Label>
                  <field.Segmented options={kinds()} />
                </field.Root>
              )}
            </form.AppField>
            <form.AppField name="text">
              {(field) => (
                <field.Root>
                  <field.Label>{m.feedback_text_label()}</field.Label>
                  <field.Textarea />
                </field.Root>
              )}
            </form.AppField>
            <p className="text-muted-foreground text-sm">
              {m.feedback_public_warning()}
            </p>
            <form.DialogFooter>
              <form.SubmitButton>{m.feedback_submit()}</form.SubmitButton>
            </form.DialogFooter>
          </form.Root>
        </form.AppForm>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
};

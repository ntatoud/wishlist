import { useSelector } from "@tanstack/react-form";
import type { AnyFormApi, ValidationError } from "@tanstack/react-form";
import { useHotkeys } from "@tanstack/react-hotkeys";
import { Effect } from "effect";
import { createContext, use, useLayoutEffect, useRef, useState } from "react";
import type { ComponentProps, SubmitEvent, ReactElement } from "react";

import { ResponsiveDialogFooter } from "@wishlist/ui/responsive-dialog";

import { useFormContext } from "#/context.ts";
import { ErrorMessages, ErrorText } from "#/field-control-error.tsx";
import { FieldRefusedError } from "#/field-refused.ts";
import { isIssuesByPath, textsOf, toMessage } from "#/messages.ts";
import type { Message } from "#/messages.ts";
import { SubmitFailedError } from "#/submit-failed.ts";

/** The issues of the form itself have the empty path; a `SubmitFailedError` is stored as its message. */
function toFormMessages(error: ValidationError): (Message | undefined)[] {
  if (isIssuesByPath(error)) {
    return [...(error[""] ?? [])];
  }

  return [toMessage(error)];
}

type FormApi = ReturnType<typeof useFormContext>;

/** The messages of the form itself: why its last submit failed. */
function FormMessages(): ReactElement | null {
  const form = useFormContext();

  const messages = useSelector(
    form.store,
    (state): ValidationError[] => state.errors
  ).flatMap((issue) => toFormMessages(issue));

  return messages.length > 0 ? (
    <ErrorText>
      <ErrorMessages errors={messages} />
    </ErrorText>
  ) : null;
}

/** Where `FormErrors` reports that it is mounted, so `form.Root` does not show the errors again at its end. */
const ErrorsPlacedContext = createContext<(placed: boolean) => void>(() => {
  // Outside a `form.Root`: nothing to tell.
});

/** Shows why the submit failed where it is mounted, in place of `form.Root`'s end. */
function FormErrors(): ReactElement | null {
  const reportErrorsPlaced = use(ErrorsPlacedContext);

  useLayoutEffect(() => {
    reportErrorsPlaced(true);

    return () => {
      reportErrorsPlaced(false);
    };
  }, [reportErrorsPlaced]);

  return <FormMessages />;
}

/**
 * A dialog's footer, with why the submit failed just above it: at `form.Root`'s end, the message
 * would sit under the button.
 */
export function FormDialogFooter(
  props: ComponentProps<typeof ResponsiveDialogFooter>
): ReactElement {
  return (
    <>
      <FormErrors />
      <ResponsiveDialogFooter {...props} />
    </>
  );
}

/** The text a screen reader says after a submit, dropped as soon as the values it was about change. */
function useAnnouncer(form: FormApi) {
  const values = useSelector(form.store, (state) => state.values);
  const [announcement, setAnnouncement] = useState({ text: "", values });

  // An edit makes it out of date for good: a reset can bring back the very values it was about.
  if (announcement.text !== "" && announcement.values !== values) {
    setAnnouncement({ text: "", values });
  }

  // Filled a frame after the submit emptied it, so a screen reader sees a change and says the same text again.
  function announce(messages: readonly (Message | undefined)[]): void {
    const text = textsOf(messages).join(". ");
    requestAnimationFrame(() => {
      setAnnouncement({ text, values: form.state.values });
    });
  }

  function clear(): void {
    setAnnouncement({ text: "", values });
  }

  return { announce, clear, text: announcement.text };
}

type Announce = ReturnType<typeof useAnnouncer>["announce"];

/**
 * Shows `error` on its field, as a refused submit does, for a request the form sends outside `onSubmit`.
 * It is a server error set on the field itself, which an edit of that field clears (`useFieldControl`).
 * Not through the form's `setErrorMap`: the form clears its own server errors when any field blurs,
 * as the field the submit came from does when the focus moves to the refused one.
 */
export function showFieldRefused(
  form: AnyFormApi,
  error: FieldRefusedError
): void {
  form.setFieldMeta(error.field, (meta) => ({
    ...meta,
    errorMap: { ...meta.errorMap, onServer: error.message },
  }));
}

function refuseField(
  form: FormApi,
  announce: Announce,
  element: HTMLFormElement,
  error: FieldRefusedError
): void {
  showFieldRefused(form, error);
  // A frame later, once the field shows the error it describes itself with.
  requestAnimationFrame(() => {
    const control = element.querySelector<HTMLElement>(
      `[name="${CSS.escape(error.field)}"]`
    );

    if (control === null || control === document.activeElement) {
      announce([error]);
    } else {
      control.focus();
    }
  });
}

function announceInvalid(
  form: FormApi,
  announce: Announce,
  element: HTMLFormElement
): void {
  const invalid = element.querySelector<HTMLElement>('[aria-invalid="true"]');

  if (invalid === null) {
    announce(form.state.errors.flatMap((issue) => toFormMessages(issue)));
  } else if (invalid === document.activeElement) {
    // Enter was pressed in the field. Focusing the focused element says nothing.
    const fieldMeta: Record<string, { errors: unknown[] } | undefined> =
      form.state.fieldMeta;

    announce(
      (fieldMeta[invalid.getAttribute("name") ?? ""]?.errors ?? []).map(
        (issue) => toMessage(issue)
      )
    );
  } else {
    invalid.focus();
  }
}

async function settle(
  form: FormApi,
  announce: Announce,
  element: HTMLFormElement
): Promise<void> {
  try {
    await form.handleSubmit();
  } catch (error) {
    if (error instanceof FieldRefusedError) {
      refuseField(form, announce, element, error);
    } else if (error instanceof SubmitFailedError) {
      form.setErrorMap({ onServer: error.message });
      announce([error]);
    } else {
      reportError(error);
    }

    return;
  }

  if (!form.state.isSubmitSuccessful) {
    announceInvalid(form, announce, element);
  }
}

export function Form({
  children,
  className,
  id,
}: Pick<
  ComponentProps<"form">,
  "children" | "className" | "id"
>): ReactElement {
  const form = useFormContext();
  const ref = useRef<HTMLFormElement>(null);
  const announcer = useAnnouncer(form);

  function requestSubmit(): void {
    ref.current?.requestSubmit();
  }

  useHotkeys(
    [
      { callback: requestSubmit, hotkey: "Meta+Enter" },
      { callback: requestSubmit, hotkey: "Control+Enter" },
    ],
    { target: ref }
  );

  const [errorsPlaced, setErrorsPlaced] = useState(false);

  function submit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();

    // The button is unavailable while a submission runs; a script or another control may still submit.
    if (form.state.isSubmitting) {
      return;
    }

    const element = event.currentTarget;

    announcer.clear();
    Effect.runFork(
      Effect.promise(async () => {
        await settle(form, announcer.announce, element);
      })
    );
  }

  return (
    // The schema validates, with its own messages, so the browser's validation is off.
    <form ref={ref} id={id} className={className} noValidate onSubmit={submit}>
      <ErrorsPlacedContext value={setErrorsPlaced}>
        {children}
      </ErrorsPlacedContext>
      {errorsPlaced ? null : <FormMessages />}
      <output className="sr-only">{announcer.text}</output>
    </form>
  );
}

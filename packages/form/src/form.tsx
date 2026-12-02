import { useSelector } from "@tanstack/react-form";
import type { AnyFieldApi, ValidationError } from "@tanstack/react-form";
import { useHotkeys } from "@tanstack/react-hotkeys";
import { Effect } from "effect";
import { createContext, use, useLayoutEffect, useRef, useState } from "react";
import type { ComponentProps, SubmitEvent, ReactElement } from "react";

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
function useFormMessages(): (Message | undefined)[] {
  const form = useFormContext();

  return useSelector(
    form.store,
    (state): ValidationError[] => state.errors
  ).flatMap((issue) => toFormMessages(issue));
}

function FormMessages(): ReactElement | null {
  const messages = useFormMessages();

  return messages.length > 0 ? (
    <ErrorText>
      <ErrorMessages errors={messages} />
    </ErrorText>
  ) : null;
}

/** Tells `form.Root` that `form.Errors` shows its errors, so it does not show them again at its end. */
const PlaceErrors = createContext<(placed: boolean) => void>(() => {
  // Outside a `form.Root`: nothing to tell.
});

/**
 * Where a form shows why its submit failed, when its end is the wrong place: above a dialog's
 * footer, so the message is not under the button. Without it, `form.Root` shows them at its end.
 */
export function FormErrors(): ReactElement | null {
  const place = use(PlaceErrors);

  useLayoutEffect(() => {
    place(true);

    return () => {
      place(false);
    };
  }, [place]);

  return <FormMessages />;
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

// As a server error set on the field itself, which an edit of that field clears (`useFieldControl`).
// Not through the form's `setErrorMap`: the form clears its own server errors when any field blurs,
// as the field the submit came from does when the focus moves to the refused one.
function refuseField(
  form: FormApi,
  announce: Announce,
  element: HTMLFormElement,
  error: FieldRefusedError
): void {
  const fieldInfo: Record<
    string,
    { instance: AnyFieldApi | null } | undefined
  > = form.fieldInfo;

  fieldInfo[error.field]?.instance?.setErrorMap({ onServer: error.message });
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
      <PlaceErrors value={setErrorsPlaced}>{children}</PlaceErrors>
      {errorsPlaced ? null : <FormMessages />}
      <output className="sr-only">{announcer.text}</output>
    </form>
  );
}

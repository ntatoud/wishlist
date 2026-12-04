import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Effect, Schema } from "effect";
import { useState } from "react";

import { EmailAlreadyUsed } from "@zenvie/contracts/auth/email-already-used";
import {
  DisplayName,
  Email,
  Password,
  SignUpInput,
} from "@zenvie/contracts/auth/sign-up";
import { Handle, HandleAlreadyUsed } from "@zenvie/contracts/users/handle";
import {
  FieldRefusedError,
  schemaFormOptions,
  showFieldRefused,
  SubmitFailedError,
  useAppForm,
} from "@zenvie/form";
import { m } from "@zenvie/i18n/messages";

import { api } from "#/lib/api.ts";
import { useSwitchUser } from "#/modules/auth/current-user.ts";

/** Step 1: how the User signs in. */
const Credentials = Schema.Struct({ email: Email, password: Password });

type CredentialsValues = typeof Credentials.Encoded;

/** Step 2: who the User is to others. */
const Profile = Schema.Struct({ displayName: DisplayName, handle: Handle });

const emptyCredentials: CredentialsValues = { email: "", password: "" };

const emptyProfile: typeof Profile.Encoded = { displayName: "", handle: "" };

const decodeSignUp = Schema.decodeSync(SignUpInput);

const isEmailAlreadyUsed = Schema.is(EmailAlreadyUsed);

const isHandleAlreadyUsed = Schema.is(HandleAlreadyUsed);

const isEmailRefusal = (
  error: FieldRefusedError | SubmitFailedError
): error is FieldRefusedError =>
  error instanceof FieldRefusedError && error.field === "email";

/** A frame later, once step 1 shows the email again with its error. */
const focusEmail = () => {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('[name="email"]')?.focus();
  });
};

/**
 * Sign-up over two steps of one page, each its own form, both kept while the
 * page is: browser Back to step 1 finds its values. Step 1 checks its values
 * here and moves on; step 2 sends the one Sign-up request with both.
 * `credentials` holds what step 1 last sent on: without it (a refresh, a pasted
 * URL, an edit after going back), step 2 shows step 1 instead.
 */
export const useSignUp = ({
  redirect,
  step,
}: {
  readonly redirect: string;
  readonly step: 2 | undefined;
}) => {
  const navigate = useNavigate({ from: "/sign-up" });
  const switchUser = useSwitchUser();
  const signUp = useMutation(api.auth.signUp.mutationOptions());
  const [credentials, setCredentials] = useState<CredentialsValues>();

  const toStep = async (to: 2 | undefined) => {
    await navigate({

      search: (previous) => ({ ...previous, step: to }),
      to: ".",
    });
  };

  const credentialsForm = useAppForm({
    ...schemaFormOptions(Credentials, emptyCredentials),
    listeners: {
      onChange: () => {
        setCredentials(undefined);
      },
    },
    onSubmit: async ({ value }) => {
      setCredentials(value);
      await toStep(2);
    },
  });

  const profileForm = useAppForm({
    ...schemaFormOptions(Profile, emptyProfile),
    onSubmit: async ({ value }) => {
      const emailRefusal = await Effect.runPromise(
        Effect.tryPromise({
          catch: (error) => {
            if (isEmailAlreadyUsed(error)) {
              return new FieldRefusedError(
                "email",
                m.auth_email_already_used(),
                { cause: error }
              );
            }

            if (isHandleAlreadyUsed(error)) {
              return new FieldRefusedError(
                "handle",
                m.auth_handle_already_used(),
                { cause: error }
              );
            }

            return new SubmitFailedError(m.auth_sign_up_failed(), {
              cause: error,
            });
          },
          try: async () =>
            await signUp.mutateAsync({
              payload: decodeSignUp({
                ...emptyCredentials,
                ...credentials,
                ...value,
              }),
            }),
        }).pipe(
          Effect.as(undefined),
          Effect.catchIf(isEmailRefusal, (error) => Effect.succeed(error))
        )
      );

      if (emailRefusal === undefined) {
        await switchUser(redirect);

        return;
      }

      // The email is step 1's: it shows there, and step 2 waits for step 1 again.
      showFieldRefused(credentialsForm, emailRefusal);
      setCredentials(undefined);
      await toStep(undefined);
      focusEmail();
    },
  });

  const shownStep = step === 2 && credentials !== undefined ? 2 : 1;

  return {
    credentialsForm,
    profileForm,
    shownStep,
    /** Step 2 asked for without step 1's values: its URL goes back to step 1. */
    showsStepOneInstead: step === 2 && shownStep === 1,
  } as const;
};

export type SignUpForms = ReturnType<typeof useSignUp>;

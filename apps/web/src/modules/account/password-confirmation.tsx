import { Effect, Schema } from "effect";
import type { ReactElement } from "react";

import { WrongPassword } from "@wishlist/contracts/auth/wrong-password";
import { FieldRefusedError, SubmitFailedError } from "@wishlist/form";
import type { FieldComponents } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";

const isWrongPassword = Schema.is(WrongPassword);

/**
 * Sends `request`, behind the User's password typed again in the field
 * `password`. A WrongPassword refuses that field; any other failure says
 * `failed`.
 */
export const confirmedByPassword = async <A,>(
  request: () => Promise<A>,
  failed: string
): Promise<A> =>
  await Effect.runPromise(
    Effect.tryPromise({
      catch: (error) =>
        isWrongPassword(error)
          ? new FieldRefusedError("password", m.account_wrong_password(), {
              cause: error,
            })
          : new SubmitFailedError(failed, { cause: error }),
      try: request,
    })
  );

/** The password typed again: the children of its `form.AppField`. */
export const renderPasswordField = (field: FieldComponents): ReactElement => (
  <field.Root>
    <field.Label>{m.account_password_label()}</field.Label>
    <field.Password autoComplete="current-password" />
  </field.Root>
);

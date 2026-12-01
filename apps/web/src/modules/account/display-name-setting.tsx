import { useHotkeys } from "@tanstack/react-hotkeys";
import { useMutation } from "@tanstack/react-query";
import { Schema } from "effect";
import { useEffect, useRef, useState } from "react";

import { ChangeDisplayName } from "@wishlist/contracts/auth/change-display-name";
import type { User } from "@wishlist/contracts/auth/current-user";
import { orSubmitFailed, schemaFormOptions, useAppForm } from "@wishlist/form";
import { m } from "@wishlist/i18n/messages";
import { Button } from "@wishlist/ui/button";

import { api } from "#/lib/api.ts";
import { AccountSetting } from "#/modules/account/account-setting.tsx";
import { useUpdateCurrentUser } from "#/modules/auth/current-user.ts";

const decodeChangeDisplayName = Schema.decodeSync(ChangeDisplayName);

const useDisplayNameForm = (user: typeof User.Type, onSaved: () => void) => {
  const updateCurrentUser = useUpdateCurrentUser();

  const change = useMutation(
    api.auth.changeDisplayName.mutationOptions({
      onSuccess: async (changed) => {
        await updateCurrentUser(changed);
      },
    })
  );

  return useAppForm({
    ...schemaFormOptions(ChangeDisplayName, { displayName: user.displayName }),
    onSubmit: async ({ value }) => {
      await orSubmitFailed(
        change.mutateAsync({ payload: decodeChangeDisplayName(value) }),
        m.account_display_name_failed()
      );
      onSaved();
    },
  });
};

/** The display name, edited in its own row: a field with Cancel and Save, Escape cancels. */
const DisplayNameForm = ({
  user,
  onDone,
}: {
  readonly user: typeof User.Type;
  readonly onDone: () => void;
}) => {
  const form = useDisplayNameForm(user, onDone);
  const ref = useRef<HTMLDivElement>(null);

  // Opened from Edit: the focus moves to the name, selected, so typing replaces it.
  useEffect(() => {
    const input = ref.current?.querySelector("input");
    input?.focus();
    input?.select();
  }, []);

  // Escape from any of the form's controls cancels.
  useHotkeys([{ callback: onDone, hotkey: "Escape" }], { target: ref });

  return (
    <div className="w-full" ref={ref}>
      <form.AppForm>
        <form.Root className="flex flex-col gap-3">
          <form.AppField name="displayName">
            {(field) => (
              <field.Root>
                <field.Text
                  aria-label={m.auth_display_name_label()}
                  autoComplete="nickname"
                />
              </field.Root>
            )}
          </form.AppField>
          <div className="flex justify-end gap-2">
            <Button onClick={onDone} size="sm" type="button" variant="ghost">
              {m.common_cancel()}
            </Button>
            <form.SubmitButton size="sm">
              {m.account_display_name_save()}
            </form.SubmitButton>
          </div>
        </form.Root>
      </form.AppForm>
    </div>
  );
};

/** The User's display name, with Edit, which turns the row into a form to change it. */
export const DisplayNameSetting = ({
  user,
  valueClassName,
}: {
  readonly user: typeof User.Type;
  readonly valueClassName: string;
}) => {
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);

  const stopEditing = () => {
    setEditing(false);
    // Back on Edit once the form is gone, so the keyboard stays in the row.
    requestAnimationFrame(() => editRef.current?.focus());
  };

  return (
    <AccountSetting label={m.auth_display_name_label()}>
      {editing ? (
        <DisplayNameForm onDone={stopEditing} user={user} />
      ) : (
        <div className="flex w-full items-center justify-between gap-3 @xl:justify-end">
          <span className={valueClassName}>{user.displayName}</span>
          <Button
            aria-label={m.account_display_name_edit_label()}
            className="-mr-3"
            onClick={() => {
              setEditing(true);
            }}
            ref={editRef}
            size="sm"
            variant="ghost"
          >
            {m.account_display_name_edit()}
          </Button>
        </div>
      )}
    </AccountSetting>
  );
};

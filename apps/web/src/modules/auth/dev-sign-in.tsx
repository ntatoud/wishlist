import { useMutation } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { DEV_USERS } from "@zenvie/contracts/auth/dev-sign-in";
import { m } from "@zenvie/i18n/messages";
import { Button } from "@zenvie/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@zenvie/ui/combobox";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@zenvie/ui/popover";
import { toast } from "@zenvie/ui/toast";

import { api } from "#/lib/api.ts";
import { useSwitchUser } from "#/modules/auth/current-user.ts";

/**
 * Whether the sign-in pages offer Dev sign-in: in development, and in a Deploy
 * Preview, whose database holds the seed alone (ADR 0006). The server answers
 * it in the same two cases (`DevTools`, apps/server/src/env.ts).
 */
export const DEV_SIGN_IN_OFFERED =
  import.meta.env.DEV || globalThis.__NETLIFY_CONTEXT__ === "deploy-preview";

// The Users signed in as most often get a button; the others are searched for.
const PINNED_HANDLES = new Set<string>(["user", "friend", "admin"]);

const pinnedUsers = DEV_USERS.filter(({ handle }) =>
  PINNED_HANDLES.has(handle)
);

const otherUsers = DEV_USERS.filter(
  ({ handle }) => !PINNED_HANDLES.has(handle)
);

const labelOf = ({
  displayName,
  email,
}: {
  readonly displayName: string;
  readonly email: string;
}) => `${displayName} (${email})`;

const noUser: string | null = null;

const subscribeNever = () => () => {
  // `body` never changes: nothing to unsubscribe from.
};

/** `document.body` in the browser, `null` while rendering on the server. */
const useBody = () =>
  useSyncExternalStore(
    subscribeNever,
    () => document.body,
    () => null
  );

/**
 * Signs in as a User of `pnpm db:seed` in one click, where `DEV_SIGN_IN_OFFERED`.
 * Lands on `redirect`, `/` by default.
 */
export const DevSignIn = ({
  redirect = "/",
}: {
  readonly redirect?: string;
}) => {
  const switchUser = useSwitchUser();
  const devSignIn = useMutation(api.auth.devSignIn.mutationOptions());
  const body = useBody();

  const signInAs = async (email: string) => {
    try {
      await devSignIn.mutateAsync({ payload: { email } });
    } catch {
      toast.error(m.auth_dev_sign_in_failed({ email }));

      return;
    }

    await switchUser(redirect);
  };

  // Floating, out of the page's flow: the page looks as it does without it. In
  // `body`, since the page's column animates with a transform, which would hold
  // a `fixed` element.
  if (body === null) {
    return null;
  }

  return createPortal(
    <Popover>
      <PopoverTrigger
        render={
          <Button
            className="bottom-safe-4 left-safe-4 fixed z-40 shadow-md"
            size="sm"
            variant="outline"
          />
        }
      >
        {m.auth_dev_sign_in_title()}
      </PopoverTrigger>
      <PopoverContent align="start" side="top">
        <PopoverHeader>
          <PopoverTitle>{m.auth_dev_sign_in_title()}</PopoverTitle>
        </PopoverHeader>
        <div className="flex flex-wrap gap-2">
          {pinnedUsers.map((user) => (
            <Button
              disabled={devSignIn.isPending}
              key={user.email}
              onClick={async () => {
                await signInAs(user.email);
              }}
              size="sm"
              variant="outline"
            >
              {user.displayName}
            </Button>
          ))}
        </div>
        <Combobox
          disabled={devSignIn.isPending}
          onValueChange={(email) => {
            if (email !== null) {
              void signInAs(email);
            }
          }}
          // Nothing stays chosen: choosing a User signs in as them.
          value={noUser}
        >
          <ComboboxInput
            aria-label={m.auth_dev_sign_in_other()}
            className="w-full"
            disabled={devSignIn.isPending}
            placeholder={m.auth_dev_sign_in_other()}
            size="sm"
          />
          <ComboboxContent>
            <ComboboxEmpty>{m.form_nothing_found()}</ComboboxEmpty>
            <ComboboxList>
              {otherUsers.map((user) => (
                <ComboboxItem
                  key={user.email}
                  label={labelOf(user)}
                  value={user.email}
                >
                  {labelOf(user)}
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </PopoverContent>
    </Popover>,
    body
  );
};

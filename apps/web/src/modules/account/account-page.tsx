import { Link } from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";
import { m } from "@wishlist/i18n/messages";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { SignOutButton } from "#/modules/auth/sign-out-button.tsx";
import { WithPermission } from "#/modules/auth/with-permission.tsx";
import { ColorSchemeSwitcher } from "#/modules/preferences/color-scheme-switcher.tsx";
import { LanguageSwitcher } from "#/modules/preferences/language-switcher.tsx";
import { InstallAppButton } from "#/modules/pwa/install-app-button.tsx";

/**
 * Who is signed in, the Language and the Color mode, Admin for a User who may
 * list Users (a phone has no avatar menu), Install the app, and Sign out.
 */
export const AccountPage = ({ user }: { readonly user: typeof User.Type }) => (
  <div className="flex flex-col gap-6">
    <PageHeader title={m.account_title()} />
    <dl className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground text-sm">
          {m.auth_display_name_label()}
        </dt>
        <dd>{user.displayName}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground text-sm">
          {m.auth_handle_label()}
        </dt>
        <dd>{m.common_handle({ handle: user.handle })}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground text-sm">
          {m.auth_email_label()}
        </dt>
        <dd>{user.email}</dd>
      </div>
      <div className="flex flex-col items-start gap-2">
        <dt className="text-muted-foreground text-sm">{m.language_label()}</dt>
        <dd>
          <LanguageSwitcher />
        </dd>
      </div>
      <div className="flex flex-col items-start gap-2">
        <dt className="text-muted-foreground text-sm">
          {m.color_scheme_label()}
        </dt>
        <dd>
          <ColorSchemeSwitcher />
        </dd>
      </div>
    </dl>
    <WithPermission permission="users:list" user={user}>
      <Link className="text-sm underline underline-offset-4" to="/admin/users">
        {m.app_admin()}
      </Link>
    </WithPermission>
    <div className="flex flex-col items-start gap-2">
      <InstallAppButton />
      <SignOutButton />
    </div>
  </div>
);

import { Link } from "@tanstack/react-router";

import type { User } from "@wishlist/contracts/auth/current-user";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { SignOutButton } from "#/modules/auth/sign-out-button.tsx";

/**
 * Who is signed in, Admin when `mayOpenAdmin` (a phone has no avatar menu),
 * and Sign out. Account settings come later.
 */
export const AccountPage = ({
  mayOpenAdmin,
  user,
}: {
  readonly mayOpenAdmin: boolean;
  readonly user: typeof User.Type;
}) => (
  <div className="flex flex-col gap-6">
    <PageHeader title="Account" />
    <dl className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground text-sm">Display name</dt>
        <dd>{user.displayName}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground text-sm">Email</dt>
        <dd>{user.email}</dd>
      </div>
    </dl>
    {mayOpenAdmin && (
      <Link className="text-sm underline underline-offset-4" to="/admin/users">
        Admin
      </Link>
    )}
    <div>
      <SignOutButton />
    </div>
  </div>
);

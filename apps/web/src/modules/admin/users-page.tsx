import { m } from "@wishlist/i18n/messages";

import { UsersTable } from "#/modules/admin/users-table.tsx";
import { PageHeader } from "#/modules/app/page-header.tsx";

/** Admin → Users: every User, through `/api/users`. */
export const UsersPage = () => (
  <div className="flex flex-col gap-6">
    <div className="flex flex-col gap-2">
      <PageHeader title={m.admin_users_title()} />
      <p className="text-muted-foreground">{m.admin_users_description()}</p>
    </div>
    <UsersTable />
  </div>
);

import { m } from "@wishlist/i18n/messages";

import { UsersTable } from "#/modules/admin/users-table.tsx";
import { PageHeader } from "#/modules/app/page-header.tsx";

/** Admin → Users: every User, through `/api/users`. */
export const UsersPage = () => (
  <div className="flex flex-col gap-6">
    <PageHeader
      description={m.admin_users_description()}
      title={m.admin_users_title()}
    />
    <UsersTable />
  </div>
);

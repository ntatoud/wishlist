import { UsersTable } from "#/modules/admin/users-table.tsx";
import { PageHeader } from "#/modules/app/page-header.tsx";

/** Admin → Users: every User, through `/api/users`. */
export const UsersPage = () => (
  <div className="flex flex-col gap-6">
    <div className="flex flex-col gap-2">
      <PageHeader title="Users" />
      <p className="text-muted-foreground">Everyone who has signed up.</p>
    </div>
    <UsersTable />
  </div>
);

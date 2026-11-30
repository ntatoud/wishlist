import { UsersTable } from "#/modules/admin/users-table.tsx";

/** Admin → Users: every User, through `/api/users`. */
export const UsersPage = () => (
  <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-8">
    <header className="flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Users
      </h1>
      <p className="text-muted-foreground">Everyone who has signed up.</p>
    </header>
    <UsersTable />
  </main>
);

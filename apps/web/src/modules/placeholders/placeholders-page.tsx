import { CreateForm } from "#/modules/placeholders/create-form.tsx";
import { List } from "#/modules/placeholders/list.tsx";

/**
 * The placeholders page: a form to add one and the list, both through
 * `/api/placeholders`.
 */
export const PlaceholdersPage = () => (
  <main className="mx-auto flex max-w-xl flex-col gap-6 p-8">
    <header className="flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Wishlist
      </h1>
      <p className="text-muted-foreground">
        Placeholders, read from and written to Postgres through{" "}
        <code className="font-mono text-sm">/api/placeholders</code>.
      </p>
    </header>
    <CreateForm />
    <List />
  </main>
);

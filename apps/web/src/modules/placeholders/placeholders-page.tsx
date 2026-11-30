import { CreateForm } from "#/modules/placeholders/create-form.tsx";
import { List } from "#/modules/placeholders/list.tsx";

/**
 * The placeholders page: a form to add one and the list, both through
 * `/api/placeholders`.
 */
export const PlaceholdersPage = () => (
  <main className="mx-auto max-w-xl p-8">
    <h1 className="text-4xl font-bold">Wishlist</h1>
    <p className="mt-2 opacity-70">
      Placeholders, read from and written to Postgres through{" "}
      <code>/api/placeholders</code>.
    </p>
    <CreateForm />
    <List />
  </main>
);

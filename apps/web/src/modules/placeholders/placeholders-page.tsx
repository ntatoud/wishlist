import { m } from "@wishlist/i18n/messages";

import { CreateForm } from "#/modules/placeholders/create-form.tsx";
import { List } from "#/modules/placeholders/list.tsx";

/**
 * The placeholders page: a form to add one and the list, both through
 * `/api/placeholders`.
 */
export const PlaceholdersPage = () => (
  <div className="flex flex-col gap-6">
    <header className="flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        {m.common_app_name()}
      </h1>
      <p className="text-muted-foreground">
        {m.placeholders_description()}{" "}
        <code className="font-mono text-sm">/api/placeholders</code>.
      </p>
    </header>
    <CreateForm />
    <List />
  </div>
);

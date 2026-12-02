import { m } from "@wishlist/i18n/messages";

import { PageHeader } from "#/modules/app/page-header.tsx";
import { CirclesList } from "#/modules/circles/circles-list.tsx";
import { NewCircleButton } from "#/modules/circles/new-circle-button.tsx";

/** The User's Circles, with New Circle beside the title. */
export const CirclesPage = () => (
  <div className="flex flex-1 flex-col gap-6">
    <PageHeader
      action={<NewCircleButton />}
      description={m.circles_description()}
      title={m.circles_title()}
    />
    <CirclesList />
  </div>
);

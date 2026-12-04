import { RiShieldCrossLine } from "@remixicon/react";

import { m } from "@zenvie/i18n/messages";

import { DeadEnd } from "#/modules/app/dead-end.tsx";

/** In place of a page the signed-in User lacks the Permission for. */
export const ForbiddenPage = () => (
  <DeadEnd
    back={m.auth_forbidden_back()}
    className="border"
    description={m.auth_forbidden_description()}
    icon={<RiShieldCrossLine aria-hidden />}
    title={m.auth_forbidden_title()}
  />
);

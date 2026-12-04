import { getRouteApi } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { DevSignIn, DEV_SIGN_IN_OFFERED } from "#/modules/auth/dev-sign-in.tsx";
import { PublicPageHeader } from "#/modules/auth/public-page-header.tsx";
import { SignInForm } from "#/modules/auth/sign-in-form.tsx";
import { SwitchPageLink } from "#/modules/auth/switch-page-link.tsx";

const route = getRouteApi("/_public/sign-in");

export const SignInPage = () => {
  const { redirect } = route.useSearch();

  return (
    <>
      <div className="relative">
        <PublicPageHeader title={m.auth_sign_in_title()} />
        {DEV_SIGN_IN_OFFERED && <DevSignIn redirect={redirect} />}
      </div>
      <SignInForm redirect={redirect} />
      <SwitchPageLink
        prompt={m.auth_sign_up_prompt()}
        redirect={redirect}
        to="/sign-up"
      >
        {m.auth_sign_up_link()}
      </SwitchPageLink>
    </>
  );
};

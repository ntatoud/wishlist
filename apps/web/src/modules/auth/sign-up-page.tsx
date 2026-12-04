import { Navigate } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { BackButton } from "#/modules/app/back-button.tsx";
import { DevSignIn, DEV_SIGN_IN_OFFERED } from "#/modules/auth/dev-sign-in.tsx";
import { PublicPageHeader } from "#/modules/auth/public-page-header.tsx";
import { SignUpCredentialsStep } from "#/modules/auth/sign-up-credentials-step.tsx";
import { SignUpProfileStep } from "#/modules/auth/sign-up-profile-step.tsx";
import { SwitchPageLink } from "#/modules/auth/switch-page-link.tsx";
import { useSignUp } from "#/modules/auth/use-sign-up.ts";

// The step not shown stays mounted, hidden: a field that unmounts drops its
// errors, so the email refused on step 2 would not show once back on step 1.
const stepClass = (shown: boolean) => (shown ? "contents" : "hidden");

/**
 * Sign-up, in two steps (`step`): step 1 the email and password, step 2 the
 * display name and Handle, then the one request. A visitor becomes a User,
 * signed in, and lands on `redirect`. In development, Dev sign-in offers the
 * seeded Users under step 1.
 */
export const SignUpPage = ({
  redirect,
  step,
}: {
  readonly redirect: string;
  readonly step?: 2;
}) => {
  const signUp = useSignUp({ redirect, step });

  // Step 2 comes only after step 1 in this page: the arrow goes back in history.
  const back =
    signUp.shownStep === 2 ? (
      <BackButton label={m.common_back()} search={{ redirect }} to="/sign-up" />
    ) : undefined;

  return (
    <>
      {signUp.showsStepOneInstead && (
        <Navigate
          from="/sign-up"
          replace
          search={(previous) => ({ ...previous, step: undefined })}
          to="."
        />
      )}
      <PublicPageHeader
        back={back}
        title={m.auth_sign_up_title()}
        description={m.auth_sign_up_description()}
      />
      <div
        ref={signUp.stepOneRef}
        className={stepClass(signUp.shownStep === 1)}
      >
        <SignUpCredentialsStep form={signUp.credentialsForm} />
        <SwitchPageLink
          prompt={m.auth_sign_in_prompt()}
          redirect={redirect}
          to="/sign-in"
        >
          {m.auth_sign_in_link()}
        </SwitchPageLink>
        {DEV_SIGN_IN_OFFERED && <DevSignIn redirect={redirect} />}
      </div>
      <div className={stepClass(signUp.shownStep === 2)}>
        <SignUpProfileStep form={signUp.profileForm} />
      </div>
    </>
  );
};

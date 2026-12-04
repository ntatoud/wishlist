import { Navigate } from "@tanstack/react-router";

import { m } from "@zenvie/i18n/messages";

import { BackButton } from "#/modules/app/back-button.tsx";
import { DevSignIn, DEV_SIGN_IN_OFFERED } from "#/modules/auth/dev-sign-in.tsx";
import { PublicPageHeader } from "#/modules/auth/public-page-header.tsx";
import { SignUpCredentialsStep } from "#/modules/auth/sign-up-credentials-step.tsx";
import { SignUpProfileStep } from "#/modules/auth/sign-up-profile-step.tsx";
import { SwitchPageLink } from "#/modules/auth/switch-page-link.tsx";
import { useSignUp } from "#/modules/auth/use-sign-up.ts";

// Both steps, each with its own title, share one grid cell, the one not shown
// invisible: the column keeps the height of the taller, so the centred title
// stays put between steps. And it stays mounted: a field that unmounts drops its errors, so the
// email refused on step 2 would not show once back on step 1.
const stepClass = (shown: boolean) =>
  `col-start-1 row-start-1 flex flex-col gap-6 ${shown ? "" : "invisible"}`;

/**
 * Sign-up, in two steps (`step`): step 1 the email and password, step 2 the
 * display name and Handle, then the one request. A visitor becomes a User,
 * signed in, and lands on `redirect`. In development, Dev sign-in offers the
 * seeded Users on step 1.
 */
export const SignUpPage = ({
  redirect,
  step,
}: {
  readonly redirect: string;
  readonly step?: 2;
}) => {
  const signUp = useSignUp({ redirect, step });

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
      <div className="grid">
        <div
          ref={signUp.stepOneRef}
          className={stepClass(signUp.shownStep === 1)}
        >
          <PublicPageHeader
            title={m.auth_sign_up_title()}
            description={m.auth_sign_up_description()}
          />
          <SignUpCredentialsStep form={signUp.credentialsForm} />
          <SwitchPageLink
            prompt={m.auth_sign_in_prompt()}
            redirect={redirect}
            to="/sign-in"
          >
            {m.auth_sign_in_link()}
          </SwitchPageLink>
        </div>
        <div className={stepClass(signUp.shownStep === 2)}>
          {/* Above the title, as on the legal pages. From `sm`, where the
              column is a card (PublicLayout), above the card instead, out of
              the flow: the title stays put. 2.5rem is the card's padding
              (`sm:p-8`) and a gap. Step 2 follows step 1 in this tab: it
              goes back. */}
          <div className="flex flex-col gap-2 sm:relative">
            <div className="flex sm:absolute sm:bottom-[calc(100%+2.5rem)] sm:-left-8">
              <BackButton
                from="/sign-up"
                label={m.common_back()}
                search={(previous) => ({ ...previous, step: undefined })}
                to="."
                withText
              />
            </div>
            <PublicPageHeader
              title={m.auth_sign_up_profile_title()}
              description={m.auth_sign_up_profile_description()}
            />
          </div>
          <SignUpProfileStep form={signUp.profileForm} />
        </div>
      </div>
      {/* Floating, outside the hidden step: shown on step 1 alone. */}
      {DEV_SIGN_IN_OFFERED && signUp.shownStep === 1 && (
        <DevSignIn redirect={redirect} />
      )}
    </>
  );
};

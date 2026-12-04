import { notFound } from "@tanstack/react-router";

import type { FeatureFlagStates } from "@zenvie/contracts/feature-flags/feature-flag";

type Flags = typeof FeatureFlagStates.Type;

/** The `beforeLoad` rule of `/welcome`: while the tour flag is off, the Tour does not exist (ADR 0008). */
export const assertTourOn = (flags: Flags): void => {
  if (!flags.tour) {
    notFound({ throw: true });
  }
};

/**
 * Where a Sign-up lands: the Tour, which then goes on to `redirect`, while the
 * tour flag is on; `redirect` itself otherwise.
 */
export const landingAfterSignUp = (redirect: string, flags: Flags): string => {
  if (!flags.tour) {
    return redirect;
  }

  return redirect === "/"
    ? "/welcome"
    : `/welcome?${new URLSearchParams({ redirect })}`;
};

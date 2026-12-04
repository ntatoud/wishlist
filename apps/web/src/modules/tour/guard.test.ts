import { isNotFound } from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";

import { ALL_FLAGS_OFF } from "@zenvie/contracts/feature-flags/feature-flag";

import { assertTourOn } from "#/modules/tour/guard.ts";

/** Whether `guard` answered the 404 page. */
const answersNotFound = (guard: () => void): boolean => {
  try {
    guard();
  } catch (error) {
    if (isNotFound(error)) {
      return true;
    }

    throw error;
  }

  return false;
};

describe("/welcome", () => {
  it("opens while the tour flag is on", () => {
    expect(
      answersNotFound(() => {
        assertTourOn({ ...ALL_FLAGS_OFF, tour: true });
      })
    ).toBeFalsy();
  });

  it("answers the 404 page while the tour flag is off", () => {
    expect(
      answersNotFound(() => {
        assertTourOn(ALL_FLAGS_OFF);
      })
    ).toBeTruthy();
  });
});

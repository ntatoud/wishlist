import { isNotFound } from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";

import { ALL_FLAGS_OFF } from "@zenvie/contracts/feature-flags/feature-flag";

import { assertTourOn, landingAfterSignUp } from "#/modules/tour/guard.ts";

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

describe("where a Sign-up lands", () => {
  it("lands on redirect while the tour flag is off", () => {
    expect(landingAfterSignUp("/invite/abc", ALL_FLAGS_OFF)).toBe(
      "/invite/abc"
    );
  });

  it("lands on the Tour, carrying redirect, while the tour flag is on", () => {
    expect(
      landingAfterSignUp("/invite/abc?x=1", { ...ALL_FLAGS_OFF, tour: true })
    ).toBe("/welcome?redirect=%2Finvite%2Fabc%3Fx%3D1");
  });

  it("leaves redirect out of the Tour's URL when it is home", () => {
    expect(landingAfterSignUp("/", { ...ALL_FLAGS_OFF, tour: true })).toBe(
      "/welcome"
    );
  });
});

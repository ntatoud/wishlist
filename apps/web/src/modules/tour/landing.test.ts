import { describe, expect, it } from "vite-plus/test";

import { ALL_FLAGS_OFF } from "@zenvie/contracts/feature-flags/feature-flag";

import { landingAfterSignUp } from "#/modules/tour/landing.ts";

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

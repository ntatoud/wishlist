import { describe, expect, it } from "vite-plus/test";

import { createFlake, fall } from "#/modules/easter-egg/christmas/snow.ts";

const flake = { phase: 0, radius: 2, speed: 100, sway: 10, x: 50, y: 0 };

describe("snow", () => {
  it("starts above the screen, so it falls in from out of sight", () => {
    const flakes = Array.from({ length: 50 }, () => createFlake(400));

    expect(flakes.filter((each) => each.y + each.radius > 0)).toStrictEqual([]);
  });

  it("falls by its speed", () => {
    expect(fall([flake], 0.5, 800)).toStrictEqual([{ ...flake, y: 50 }]);
  });

  it("is gone once past the bottom of the screen", () => {
    expect(fall([{ ...flake, y: 795 }], 0.1, 800)).toStrictEqual([]);
  });
});

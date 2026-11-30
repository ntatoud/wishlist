import { describe, expect, it } from "vite-plus/test";

import { fn } from "../src/index";

describe(fn, () => {
  it("returns the greeting", () => {
    expect(fn()).toBe("Hello, tsdown!");
  });
});

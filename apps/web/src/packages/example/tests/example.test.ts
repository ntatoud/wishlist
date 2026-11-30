import { describe, expect, it } from "vite-plus/test";

import { greet } from "../index.ts";

describe(greet, () => {
  it("greets by name", () => {
    expect(greet(" Ada ")).toBe("Hello, Ada!");
  });

  it("falls back for a blank name", () => {
    expect(greet("  ")).toBe("Hello, stranger!");
  });
});

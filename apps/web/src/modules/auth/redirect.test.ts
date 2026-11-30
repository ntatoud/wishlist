import { describe, expect, it } from "vite-plus/test";

import { redirectAfterSignIn } from "#/modules/auth/redirect.ts";

describe("the redirect after Sign-in", () => {
  it("keeps a path of the app, with its search and hash", () => {
    expect(redirectAfterSignIn("/lists/42?tab=items#top")).toBe(
      "/lists/42?tab=items#top"
    );
  });

  it("goes to / without a redirect", () => {
    expect(redirectAfterSignIn(undefined)).toBe("/");
  });

  it.each([
    ["an absolute URL", "https://evil.example/steal"],
    ["a protocol-relative URL", "//evil.example/steal"],
    ["a backslash that browsers read as a slash", "/\\evil.example"],
    ["a path that normalizes to //host", "/.//evil.example"],
    ["an encoded dot that normalizes to //host", "/%2e//evil.example"],
    ["a relative path", "lists/42"],
    ["an empty string", ""],
  ])("ignores %s", (_case, redirect) => {
    expect(redirectAfterSignIn(redirect)).toBe("/");
  });
});

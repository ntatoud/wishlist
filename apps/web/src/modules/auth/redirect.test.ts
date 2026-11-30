import { Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { SignInSearch } from "#/modules/auth/redirect.ts";

const decode = Schema.decodeUnknownSync(SignInSearch);

describe("the search params of /sign-in", () => {
  it("keep a redirect to a path of the app, with its search and hash", () => {
    expect(decode({ redirect: "/lists/42?tab=items#top" })).toStrictEqual({
      redirect: "/lists/42?tab=items#top",
    });
  });

  it("redirect to / without a redirect", () => {
    expect(decode({})).toStrictEqual({ redirect: "/" });
  });

  it.each([
    ["an absolute URL", "https://evil.example/steal"],
    ["a protocol-relative URL", "//evil.example/steal"],
    ["a backslash that browsers read as a slash", "/\\evil.example"],
    ["a path that normalizes to //host", "/.//evil.example"],
    ["an encoded dot that normalizes to //host", "/%2e//evil.example"],
    ["a relative path", "lists/42"],
    ["an empty string", ""],
    // The router parses `?redirect=42` as a number.
    ["a number", 42],
  ])("redirect to / instead of %s", (_case, redirect) => {
    expect(decode({ redirect })).toStrictEqual({ redirect: "/" });
  });
});

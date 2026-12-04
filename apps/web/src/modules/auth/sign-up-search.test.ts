import { Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { SignUpSearch } from "#/modules/auth/sign-up-search.ts";

const decode = Schema.decodeUnknownSync(SignUpSearch);

describe("the search params of Sign-up", () => {
  it("reads step 2", () => {
    expect(decode({ redirect: "/invite/abc", step: 2 })).toStrictEqual({
      redirect: "/invite/abc",
      step: 2,
    });
  });

  it("leaves the step out on step 1", () => {
    expect(decode({})).toStrictEqual({ redirect: "/" });
  });

  it("drops a step it does not know, instead of failing the page", () => {
    expect(decode({ step: 3 })).toStrictEqual({ redirect: "/" });
    expect(decode({ step: "two" })).toStrictEqual({ redirect: "/" });
  });
});

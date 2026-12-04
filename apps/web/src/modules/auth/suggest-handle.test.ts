import { describe, expect, it } from "vite-plus/test";

import { HANDLE_PATTERN } from "@zenvie/contracts/users/handle";

import { suggestHandle } from "#/modules/auth/suggest-handle.ts";

describe("the Handle suggested from a display name", () => {
  it("lowercases it, removes accents and turns spaces into underscores", () => {
    expect(suggestHandle("Élodie Martin")).toBe("elodie_martin");
    expect(suggestHandle("François Gaëlle")).toBe("francois_gaelle");
  });

  it("drops leading characters until a letter", () => {
    expect(suggestHandle("42 Jonathan")).toBe("jonathan");
    expect(suggestHandle("_ 7 Ada")).toBe("ada");
  });

  it("drops any other character", () => {
    expect(suggestHandle("Ada (Lovelace)!")).toBe("ada_lovelace");
    expect(suggestHandle("Jean-Luc O'Neil 2")).toBe("jeanluc_oneil_2");
    expect(suggestHandle("Zoé 🎄")).toBe("zoe_");
  });

  it("cuts it to 20 characters", () => {
    expect(suggestHandle("Maximilian Alexander Wolfgang")).toBe(
      "maximilian_alexander"
    );
  });

  it("suggests nothing under 3 characters", () => {
    expect(suggestHandle("42 Jo")).toBe("");
    expect(suggestHandle("Al")).toBe("");
    expect(suggestHandle("")).toBe("");
    expect(suggestHandle("李小龍")).toBe("");
  });

  it("suggests only Handles the contract accepts", () => {
    const names = [
      "Élodie Martin",
      "42 Jo",
      "  Ada  ",
      "Ñandú Ölçer Ærø",
      "Maximilian Alexander Wolfgang",
      "123",
      "a_1",
      "___bob___",
    ];

    for (const name of names) {
      expect(suggestHandle(name)).toSatisfy(
        (suggestion: string) =>
          suggestion === "" || HANDLE_PATTERN.test(suggestion)
      );
    }
  });
});

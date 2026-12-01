import { beforeAll, describe, expect, it } from "vite-plus/test";

import { extractLocaleFromRequestAsync } from "@wishlist/i18n/runtime";

import {
  defineLinkLanguageStrategy,
  withLinkLanguage,
} from "#/modules/preferences/link-language.ts";

const request = (url: string, headers: Record<string, string> = {}) =>
  new Request(url, { headers });

describe("the Language of a shared link", () => {
  beforeAll(() => {
    defineLinkLanguageStrategy();
  });

  it("renders a link shared in French in French without a cookie", async () => {
    const shared = withLinkLanguage(
      new URL("https://wishlist.app/invite/abc"),
      "fr"
    );

    await expect(
      extractLocaleFromRequestAsync(
        request(shared.href, { "accept-language": "en-US" })
      )
    ).resolves.toBe("fr");
  });

  it("keeps the visitor's Language Preference over the link's", async () => {
    await expect(
      extractLocaleFromRequestAsync(
        request("https://wishlist.app/invite/abc?language=fr", {
          cookie: "language=en",
        })
      )
    ).resolves.toBe("en");
  });

  it("ignores a Language the app does not speak", async () => {
    await expect(
      extractLocaleFromRequestAsync(
        request("https://wishlist.app/invite/abc?language=xx", {
          "accept-language": "fr-FR",
        })
      )
    ).resolves.toBe("fr");
  });
});

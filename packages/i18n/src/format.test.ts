import { describe, expect, it } from "vite-plus/test";

import {
  currencyName,
  formatDate,
  formatDateTime,
  formatPrice,
} from "#/format.ts";
import { paraglideMiddleware } from "#/paraglide/server.js";

/** What `format` gives during a request whose `language` cookie names `locale`. */
const formattedIn = async (
  locale: string,
  format: () => string
): Promise<string> => {
  let formatted = "";

  await paraglideMiddleware(
    new Request("https://wishlist.localhost/", {
      headers: { cookie: `language=${locale}` },
    }),
    () => {
      formatted = format();

      return new Response();
    }
  );

  return formatted;
};

const date = new Date(Date.UTC(2026, 10, 30, 15, 4));

describe("the formats of the current Language", () => {
  it("write a price with the separators and the symbol where each Language puts them", async () => {
    // Intl separates thousands in French with a narrow no-break space, and the symbol with a no-break space.
    await expect(
      formattedIn("en", () => formatPrice(1234.5, "EUR"))
    ).resolves.toBe("€1,234.50");
    await expect(
      formattedIn("fr", () => formatPrice(1234.5, "EUR"))
    ).resolves.toBe("1 234,50 €");
  });

  it("name a currency in each Language's words", async () => {
    await expect(formattedIn("en", () => currencyName("USD"))).resolves.toBe(
      "US Dollar"
    );
    await expect(formattedIn("fr", () => currencyName("USD"))).resolves.toBe(
      "dollar des États-Unis"
    );
  });

  it("write a date in each Language's words", async () => {
    await expect(
      formattedIn("en", () => formatDateTime(date))
    ).resolves.toContain("Nov 30, 2026");
    await expect(
      formattedIn("fr", () => formatDateTime(date))
    ).resolves.toContain("30 nov. 2026");
  });

  it("write a day without its time in each Language's words", async () => {
    await expect(formattedIn("en", () => formatDate(date))).resolves.toBe(
      "Nov 30, 2026"
    );
    await expect(formattedIn("fr", () => formatDate(date))).resolves.toBe(
      "30 nov. 2026"
    );
  });
});

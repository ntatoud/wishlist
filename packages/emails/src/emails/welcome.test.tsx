import { describe, expect, it } from "vite-plus/test";

import { renderWelcomeEmail } from "#/emails/welcome.tsx";

const recipient = {
  appUrl: "https://zenvie.example/",
  displayName: "Alice Martin",
  handle: "alice",
};

describe("the Welcome email", () => {
  it("greets the User by name and Handle in HTML, linking to the app", async () => {
    const { html, subject } = await renderWelcomeEmail(recipient, "en");

    expect(subject).toBe("Welcome to Zenvie");
    expect(html).toContain("Hi Alice Martin,");
    expect(html).toContain("@alice");
    expect(html).toContain('href="https://zenvie.example/"');
  });

  it("says the same in plain text, without markup", async () => {
    const { text } = await renderWelcomeEmail(recipient, "en");

    expect(text).toContain("Hi Alice Martin,");
    expect(text).toContain("@alice");
    expect(text).toContain("https://zenvie.example/");
    expect(text).not.toContain("<");
  });

  it("is worded in the given Language", async () => {
    const { html, subject, text } = await renderWelcomeEmail(recipient, "fr");

    expect(subject).toBe("Bienvenue sur Zenvie");
    expect(html).toContain('lang="fr"');
    expect(text).toContain("Bonjour Alice Martin,");
  });
});

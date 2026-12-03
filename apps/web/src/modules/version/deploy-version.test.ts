import { describe, expect, it } from "vite-plus/test";

import { deployVersion } from "#/modules/version/deploy-version.ts";

const sha = "3a94b2e0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6";

describe(deployVersion, () => {
  it("is the last tag alone in production", () => {
    expect(
      deployVersion({ context: "production", sha, tags: ["v0.3.1", "v0.4.0"] })
    ).toBe("0.4.0");
  });

  it("names the Deploy Preview's review and the short SHA", () => {
    expect(
      deployVersion({
        context: "deploy-preview",
        reviewId: "212",
        sha,
        tags: ["v0.4.0"],
      })
    ).toBe("0.4.0-pr.212.3a94b2e");
  });

  it("reads a Deploy Preview without its review ID as a branch deploy", () => {
    expect(
      deployVersion({ context: "deploy-preview", sha, tags: ["v0.4.0"] })
    ).toBe("0.4.0-branch.3a94b2e");
  });

  it("marks a branch deploy", () => {
    expect(
      deployVersion({ context: "branch-deploy", sha, tags: ["v0.4.0"] })
    ).toBe("0.4.0-branch.3a94b2e");
  });

  it("marks a local build, outside Netlify", () => {
    expect(deployVersion({ sha, tags: ["v0.4.0"] })).toBe(
      "0.4.0-local.3a94b2e"
    );
  });

  it("starts from 0.0.0 with no tag", () => {
    expect(deployVersion({ context: "production", sha, tags: [] })).toBe(
      "0.0.0"
    );
  });

  it("takes the highest version, not the last listed, and skips other tags", () => {
    expect(
      deployVersion({
        context: "production",
        sha,
        tags: ["v0.10.0", "v0.9.3", "nightly", "v1.0.0-rc.1", "v0.2.0"],
      })
    ).toBe("0.10.0");
  });
});

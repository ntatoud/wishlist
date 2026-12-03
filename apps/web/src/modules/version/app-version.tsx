declare global {
  /**
   * The version this bundle was built as, baked in by its build
   * (`deployVersion`, apps/web/vite.config.ts). Undefined under Vitest.
   */
  var __APP_VERSION__: string | undefined;
  /** The full SHA of the commit it was built from, baked in the same way; empty without git. */
  var __APP_COMMIT__: string | undefined;
}

const REPO_URL = "https://github.com/ntatoud/zenvie";

// A production build shows its bare release, `X.Y.Z` (deployVersion).
const release = /^\d+\.\d+\.\d+$/u;

/**
 * Where the version links: a release to its GitHub Release page (which
 * still shows the tag when it has no notes), any other build to its commit.
 */
const versionUrl = (version: string, commit: string | undefined) => {
  if (release.test(version)) {
    return `${REPO_URL}/releases/tag/v${version}`;
  }

  return commit === undefined || commit === ""
    ? undefined
    : `${REPO_URL}/commit/${commit}`;
};

// Centered under a flex column, as the last line of the account page.
const className = "text-muted-foreground self-center text-xs";

/**
 * The deploy's version, small and muted, linking to its release in
 * production and to the commit it was built from elsewhere.
 */
export const AppVersion = () => {
  const version = globalThis.__APP_VERSION__;

  if (version === undefined) {
    return null;
  }

  const href = versionUrl(version, globalThis.__APP_COMMIT__);

  if (href === undefined) {
    return <p className={className}>{version}</p>;
  }

  return (
    <a
      className={`${className} underline-offset-4 hover:underline`}
      href={href}
      rel="noreferrer"
      target="_blank"
    >
      {version}
    </a>
  );
};

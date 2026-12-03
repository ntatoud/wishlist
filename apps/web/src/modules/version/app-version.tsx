declare global {
  /**
   * The version this bundle was built as, baked in by its build
   * (`deployVersion`, apps/web/vite.config.ts). Undefined under Vitest.
   */
  var __APP_VERSION__: string | undefined;
  /** The full SHA of the commit it was built from, baked in the same way; empty without git. */
  var __APP_COMMIT__: string | undefined;
}

const commitUrl = (sha: string) =>
  `https://github.com/ntatoud/zenvie/commit/${sha}`;

// Centered under a flex column, as the last line of the account page.
const className = "text-muted-foreground self-center text-xs";

/** The deploy's version, small and muted, linking to the commit it was built from. */
export const AppVersion = () => {
  const version = globalThis.__APP_VERSION__;
  const commit = globalThis.__APP_COMMIT__;

  if (version === undefined) {
    return null;
  }

  if (commit === undefined || commit === "") {
    return <p className={className}>{version}</p>;
  }

  return (
    <a
      className={`${className} underline-offset-4 hover:underline`}
      href={commitUrl(commit)}
      rel="noreferrer"
      target="_blank"
    >
      {version}
    </a>
  );
};

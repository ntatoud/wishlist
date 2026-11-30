// @ts-check
// Deep-module enforcement for dependency-cruiser, shared by every app.
//
// Each module under the modules root is a DEEP MODULE: a lot of behaviour
// behind a small interface. A module's PUBLIC SURFACE is its ENTRY POINTS:
// the files at the module root. Implementation lives in SUBFOLDERS and is
// private (by convention `lib/` for implementation and `tests/` for tests,
// though any subfolder is private). A module may expose several small entry
// points (index.ts, client.ts, server.ts, …); prefer that over one giant
// barrel index.
//
// The `$1` back-references let a module reach its own internals while
// outsiders can't: don't flatten them into per-module rules.

/**
 * @param {string} modulesRoot Where modules live, relative to the app root.
 *   One immediate child dir per module (flat, no nesting).
 * @returns {import("dependency-cruiser").IConfiguration} The forbidden rules and options for that root.
 */
export const deepModules = (modulesRoot) => {
  const R = modulesRoot;
  // A module's private internals: anything nested inside a module subfolder.
  // The module's root files are its entry points and stay importable.
  const MODULE_INTERNALS = `^${R}/[^/]+/[^/]+/`;

  return {
    forbidden: [
      {
        comment:
          "App code may import a module's entry points (its root files), but nothing inside its subfolders.",
        // Importer is NOT inside any module.
        from: { pathNot: `^${R}/` },
        name: "entrypoint-boundary-from-app",
        severity: "error",
        to: { path: MODULE_INTERNALS },
      },
      {
        comment:
          "A module's own files import each other freely, but may reach OTHER modules only through their entry points.",
        // Importer is inside module $1, and is not a test file.
        from: { path: `^${R}/([^/]+)/`, pathNot: `^${R}/[^/]+/tests/` },
        name: "entrypoint-boundary-across-modules",
        severity: "error",
        to: {
          path: MODULE_INTERNALS,
          // Same module: intra-module freedom.
          pathNot: `^${R}/$1/`,
        },
      },
      {
        comment:
          "Tests exercise modules through their entry points: they may import entry points and their own tests/ fixtures, never internals, not even their own.",
        // A test file, in module $1.
        from: { path: `^${R}/([^/]+)/tests/` },
        name: "tests-through-entrypoints",
        severity: "error",
        to: {
          path: MODULE_INTERNALS,
          // Own tests/ fixtures are allowed.
          pathNot: `^${R}/$1/tests/`,
        },
      },
      {
        comment:
          "A module's tests/ folder is reachable only from tests: nothing else may import fixtures.",
        // Importer is not itself a test.
        from: { pathNot: `^${R}/[^/]+/tests/` },
        name: "tests-folder-is-private",
        severity: "error",
        to: { path: `^${R}/[^/]+/tests/` },
      },
      {
        comment: "No runtime dependency cycles.",
        from: {},
        name: "no-circular",
        severity: "error",
        // Type-only edges (e.g. TanStack Router's generated `Register`
        // augmentation) are erased at runtime.
        to: { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } },
      },
      // Layering (which modules may depend on which) is a separate concern.
      // Add rules here when needed, e.g.:
      // {
      //   name: "ui-may-not-depend-on-billing",
      //   severity: "error",
      //   from: { path: `^${R}/ui/` },
      //   to: { path: `^${R}/billing/` },
      // },
    ],
    options: {
      doNotFollow: { path: "node_modules" },
      enhancedResolveOptions: {
        extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
      },
      // typescript@7 ships no JS compiler API, so parse with swc instead.
      parser: "swc",
      tsConfig: { fileName: "tsconfig.json" },
    },
  };
};

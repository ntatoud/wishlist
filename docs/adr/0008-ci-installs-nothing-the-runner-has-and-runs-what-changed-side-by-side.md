# CI installs nothing the runner has, and runs what changed side by side

The CI `Ready` job took 2 to 6 minutes, one step after another on one runner. Over 25 green runs:

- Installing Chromium's system libraries with apt took 10-20s, and 171-337s on 4 of them, waiting on the Ubuntu mirror.
- `vp run ready` took 60-140s on a pull request: the browser tests of `packages/ui` alone took 56s, one file at a time, and `apps/web`'s did not start until they ended, as `vp run -r` orders a package after the ones it depends on.
- `vp run` hit its task cache 0 times out of 22: the cache is lost with the runner, so the push run on `main` repeats the typecheck, tests and build its pull request already ran.

mattpocock/cookout and pingdotgg/t3code, both on GitHub-hosted runners with Vitest browser tests, met the same costs and took the choices below.

## Decision

- **No apt on the common path.** `ubuntu-latest` already has every library Chromium's headless shell needs. The job restores the shell from `actions/cache`, keyed on the installed Playwright version, downloads it on a miss, and runs `playwright install-deps` only when `ldd` finds a library missing.
- **Tests run side by side.** No `test` task declares a `dependsOn`, and each resolves workspace packages from source, so the dependency order bought only idle time: tests run with `vp run --parallel`.
- **The task cache outlives the runner.** `vp run`'s task cache is saved by pushes to `main` and restored by pull requests, so a task whose inputs a pull request leaves unchanged is a cache hit. A pull request never saves it: one cannot read another's cache, and its entries would evict `main`'s. `vp run test` (`--changed origin/main`) is never cached: its fingerprint holds the tree but not the base it diffs against, so a pull request whose tree matches a run of `main`'s would replay that run, which selected no test. A push to `main` runs every test, and that run is cached.
- **Separate jobs, not one.** Static checks (format, lint, typecheck, build), the browser tests sharded by `--shard`, and the server tests each run on a runner of their own, and one last job named `Ready` passes only when each of them passed.
- **Caches for what each job recomputes.** Vitest's module cache and Node's compile cache (`NODE_COMPILE_CACHE`) are saved by `main` and restored by pull requests, as the task cache is.
- **Server tests set up less.** Each server test suite builds a PGlite database, runs every migration and hashes a password with Argon2id at its production cost; tests pay this once, or at a test cost.

## Considered Options

- Running the job in the `mcr.microsoft.com/playwright` image: it has Chromium and its libraries, but pulling the image with three browsers costs about as much as the apt install it removes on a good day, and its tag must follow the Playwright version by hand.
- Turning on `fileParallelism` for the browser tests: one browser page has the focus, so the keystrokes of one file go to another's elements. Sharding over runners gives each shard a browser of its own.
- A remote task cache shared with developers' machines (t3code's): it needs a server and a token, for a repo whose `main` runs a few times a day.
- Timing-based shards (cookout's): worth it past a few minutes per shard; `--shard` by file count is enough at today's size.

## Consequences

- A Playwright upgrade misses the Chromium cache once, on the first run that has it, which downloads the shell and saves it.
- A pull request's first run, and any run after `main`'s cache entry expires (7 days unused), hits no task cache and costs what a run costs today.
- A test task that comes to depend on another package's build output needs its `dependsOn` declared again: `--parallel` no longer orders it.
- Adding a CI job means adding it to `Ready`'s `needs`, or a failure in it goes unseen.

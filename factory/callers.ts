/**
 * `vpr callers [base]`: the exported symbols that existed at `base` (default
 * `origin/main`) and whose declaration the diff to HEAD touches, one per line,
 * from the graphify code graph. These are the symbols a PR's Callers section
 * lists, each with what graphify `affected` names for it (open-pr, review).
 * Picking them by hand left some out; this lists them the same way for both.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

interface Declaration {
  readonly name: string;
  readonly line: number;
}

// 64 MiB: a whole-branch diff or the graph outgrows execFileSync's 1 MiB default.
const OUTPUT_LIMIT = 67_108_864;

const git = (...args: string[]) =>
  execFileSync("git", args, {
    encoding: "utf-8",
    maxBuffer: OUTPUT_LIMIT,
    stdio: ["ignore", "pipe", "ignore"],
  });

const SOURCE = /\.tsx?$/u;
const TEST = /\.test\.tsx?$/u;
const FILE_HEADER = /^\+\+\+ b\/(?<file>.+)$/mu;
const HUNKS = /^@@ -\d+(?:,\d+)? \+(?<start>\d+)(?:,(?<count>\d+))? @@/gmu;

const isSource = (file: string) => SOURCE.test(file) && !TEST.test(file);

/** `count` lines from `start`; a deletion (count 0) counts as the line after it. */
const range = (start: number, count: number) =>
  Array.from({ length: Math.max(count, 1) }, (_, index) => start + index);

/** The new-side lines the hunks of one file's diff touch. */
const sectionLines = (section: string) =>
  [...section.matchAll(HUNKS)].flatMap(({ groups }) =>
    range(Number(groups?.start), Number(groups?.count ?? "1"))
  );

/** The new-side lines the diff touches, by source file. A deleted file names none. */
const touchedLines = (base: string) =>
  new Map(
    git("diff", "--unified=0", `${base}...HEAD`)
      .split(/^diff --git /mu)
      .flatMap((section) => {
        const file = FILE_HEADER.exec(section)?.groups?.file ?? "";

        return isSource(file)
          ? [[file, new Set(sectionLines(section))] as const]
          : [];
      })
  );

// jq reads the graph: each declaration as `<file>\t<line>\t<name>`, line 1
// (the file's own node) left out.
const GRAPH_ROWS = String.raw`.nodes[] | select([.source_file, .source_location, .label] | all(type == "string")) | select(.source_location != "L1") | [.source_file, (.source_location | ltrimstr("L")), (.label | rtrimstr("()"))] | select(.[2] | test("^[A-Za-z_$][A-Za-z0-9_$]*$")) | @tsv`;

const graphRows = execFileSync(
  "jq",
  ["-r", GRAPH_ROWS, "graphify-out/graph.json"],
  { encoding: "utf-8", maxBuffer: OUTPUT_LIMIT }
);

const builtAt = execFileSync(
  "jq",
  ["-r", ".built_at_commit", "graphify-out/graph.json"],
  { encoding: "utf-8" }
).trim();

const declarationsByFile = new Map<string, Declaration[]>();

for (const row of graphRows.split("\n")) {
  const [file, at, name] = row.split("\t");

  if (file !== undefined && at !== undefined && name !== undefined) {
    declarationsByFile.set(file, [
      ...(declarationsByFile.get(file) ?? []),
      { line: Number(at), name },
    ]);
  }
}

const exportsName = (source: string, name: string) =>
  new RegExp(`^export\\b[^=({]*\\b${name}\\b`, "mu").test(source);

const atBase = (base: string, file: string) => {
  try {
    return git("show", `${base}:${file}`);
  } catch {
    // A file the PR adds: none of its symbols existed.
    return "";
  }
};

const base = process.argv[2] ?? "origin/main";
const head = git("rev-parse", "HEAD").trim();

if (builtAt !== head) {
  process.stderr.write(
    "The graph is not at HEAD: run `graphify update .` first.\n"
  );
}

// A line at column 0 that opens something new (not `}`, `)`, `]` or `>`) ends the
// declaration above it.
const OPENS_TOP_LEVEL = /^[^\s})\]>]/u;

/** The last line of the declaration starting at `start` (1-based), in `source` split by line. */
const endOf = (rows: readonly string[], start: number) => {
  const next = rows.findIndex(
    (row, index) => index >= start && OPENS_TOP_LEVEL.test(row)
  );

  return next === -1 ? rows.length : next;
};

for (const [file, lines] of touchedLines(base)) {
  const before = atBase(base, file);
  const now = readFileSync(file, "utf-8");
  const rows = now.split("\n");

  const changed = (declarationsByFile.get(file) ?? []).filter(({ line }) =>
    [...lines].some(
      (touched) => touched >= line && touched <= endOf(rows, line)
    )
  );

  for (const { name, line } of changed) {
    if (exportsName(before, name) && exportsName(now, name)) {
      process.stdout.write(`${name} ${file}:${line}\n`);
    }
  }
}

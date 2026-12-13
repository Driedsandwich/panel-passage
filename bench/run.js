import { writeFileSync } from "node:fs";
import { compareV1 } from "../core/v1.js";
import { generateCases, layoutCount, seed } from "./pages.js";

const labels = {
  swapped_panels: "Swapped panels detected",
  swapped_balloons: "Swapped balloons detected",
  tall_panel_wrong_row: "Tall panel in wrong row detected",
  clean_pages: "Clean pages with false flags",
};

function measure(cases, compare, pairKey) {
  const scores = Object.fromEntries(Object.keys(labels).map((key) => [
    key, { matched: 0, total: 0 },
  ]));
  for (const example of cases) {
    const flags = compare(example.page);
    const score = scores[example.kind];
    const pair = example[pairKey];
    score.total++;
    const matched = example.kind === "clean_pages"
      ? flags.length > 0
      : pair && flags.some((flag) =>
        flag.expectedFirst === pair[0] && flag.expectedSecond === pair[1]
      );
    if (matched) score.matched++;
  }
  for (const score of Object.values(scores)) {
    score.rate = `${(100 * score.matched / score.total).toFixed(2)}%`;
  }
  return scores;
}

function report(results) {
  const { v1, v2 } = results;
  const cell = ({ matched, total, rate }) => `${matched}/${total} (${rate})`;
  const header = v2 ? "| Metric | v1 | v2 |" : "| Metric | v1 |";
  const divider = v2 ? "| --- | ---: | ---: |" : "| --- | ---: |";
  return [
    "# Panel Passage benchmark",
    "",
    `Seed \`${seed}\`. Generated ${layoutCount} layouts and scored ${results.cases} clean or mutated cases.`,
    "",
    header,
    divider,
    ...Object.entries(labels).map(([kind, label]) =>
      v2 ? `| ${label} | ${cell(v1[kind])} | ${cell(v2[kind])} |`
        : `| ${label} | ${cell(v1[kind])} |`
    ),
    "",
    "Run this command from the `files/` folder.",
    "",
    "```sh",
    v2 ? "node bench/run.js" : "node bench/run.js --v1",
    "```",
    "",
  ].join("\n");
}

const cases = generateCases();
const results = {
  seed,
  layouts: layoutCount,
  cases: cases.length,
  v1: measure(cases, compareV1, "panelPair"),
};

if (!process.argv.includes("--v1")) {
  const { compare } = await import("../core/panel-passage.js");
  results.v2 = measure(cases, compare, "balloonPair");
  writeFileSync(new URL("RESULTS_v1_v2.json", import.meta.url), JSON.stringify(results, null, 2) + "\n");
  writeFileSync(new URL("RESULTS.md", import.meta.url), report(results));
}
console.log(report(results));

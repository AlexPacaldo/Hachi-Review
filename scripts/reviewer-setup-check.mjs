import { pathToFileURL } from "node:url";

const MODULE_URL = pathToFileURL(new URL("../src/utils/reviewerLimits.js", import.meta.url).pathname.replace(/^\//, "")).href;
const { getReviewerQuestionCountRange } = await import(MODULE_URL);

const cases = [
  ["small reviewers default to all questions", 7, { minimum: 7, maximum: 7 }],
  ["larger reviewers default to all available questions", 60, { minimum: 10, maximum: 60 }],
  ["the slider reaches the 150-question reviewer limit", 150, { minimum: 10, maximum: 150 }],
  ["reviewers above the limit remain capped at 150", 366, { minimum: 10, maximum: 150 }],
  ["an empty reviewer has a zero range", 0, { minimum: 0, maximum: 0 }]
];

let failures = 0;

for (const [label, total, expected] of cases) {
  const actual = getReviewerQuestionCountRange(total);
  const passed = JSON.stringify(actual) === JSON.stringify(expected);
  if (!passed) failures += 1;
  console.log(`  ${passed ? "ok  " : "FAIL"} ${label}`);
  if (!passed) console.log(`        expected ${JSON.stringify(expected)}\n        actual   ${JSON.stringify(actual)}`);
}

console.log(`\n${cases.length - failures}/${cases.length} checks passed.`);
if (failures) process.exitCode = 1;

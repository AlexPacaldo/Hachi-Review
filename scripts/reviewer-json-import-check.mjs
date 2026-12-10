import { pathToFileURL } from "node:url";

const MODULE_URL = pathToFileURL(new URL("../src/pages/generator/reviewerJsonImport.js", import.meta.url).pathname.replace(/^\//, "")).href;

globalThis.localStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  key: () => null,
  get length() {
    return 0;
  }
};

const { parseReviewerJsonImport } = await import(MODULE_URL);
let checks = 0;
let failures = 0;

function check(label, run, expected) {
  checks += 1;
  let actual;
  try {
    actual = run();
  } catch (error) {
    actual = `throws: ${error.message}`;
  }
  const passed = JSON.stringify(actual) === JSON.stringify(expected);
  if (!passed) failures += 1;
  console.log(`  ${passed ? "ok  " : "FAIL"} ${label}`);
  if (!passed) console.log(`        expected ${JSON.stringify(expected)}\n        actual   ${JSON.stringify(actual)}`);
}

function sampleReviewer(title = "Networking Basics") {
  return {
    title,
    subject: "Networking",
    questionType: "multiple_choice",
    questions: [{
      id: "q1",
      type: "multiple_choice",
      difficulty: "medium",
      style: "direct",
      topic: "Protocols",
      question: "Which protocol is used?",
      choices: { A: "HTTP", B: "FTP", C: "SSH", D: "SMTP" },
      correctAnswer: "C",
      answerText: "SSH",
      explanation: "SSH provides secure remote access."
    }]
  };
}

const wrapped = JSON.stringify({ reviewers: [sampleReviewer(), sampleReviewer("Routing Basics")] });
check("imports a reviewers wrapper and assigns distinct fresh ids", () => {
  const reviewers = parseReviewerJsonImport(wrapped, { uniqueToken: "test-batch" });
  return [
    reviewers.length,
    reviewers.map((reviewer) => reviewer.reviewerId),
    reviewers.every((reviewer) => reviewer.questions[0].answerText === "SSH")
  ];
}, [2, ["networking-basics-import-test-batch-1", "routing-basics-import-test-batch-2"], true]);

check("imports a single reviewer object", () => parseReviewerJsonImport(JSON.stringify(sampleReviewer())).length, 1);
check("rejects malformed JSON", () => parseReviewerJsonImport("{"), "throws: The selected file is not valid JSON.");
check("rejects an incorrect answer text", () => {
  const reviewer = sampleReviewer();
  reviewer.questions[0].answerText = "HTTP";
  return parseReviewerJsonImport(JSON.stringify(reviewer)).length;
}, "throws: Reviewer 1, question 1 answerText must exactly match its correct choice.");
check("rejects a reviewer over the app question limit", () => {
  const reviewer = sampleReviewer();
  reviewer.questions = Array.from({ length: 151 }, (_, index) => ({ ...reviewer.questions[0], id: `q${index + 1}` }));
  return parseReviewerJsonImport(JSON.stringify(reviewer)).length;
}, "throws: Reviewer 1 has 151 questions; split it into reviewers with no more than 150 each.");
check("rejects a batch if any reviewer is invalid", () => {
  const valid = sampleReviewer();
  const invalid = sampleReviewer("Missing Choice");
  invalid.questions[0].choices.D = "";
  return parseReviewerJsonImport(JSON.stringify([valid, invalid])).length;
}, "throws: Reviewer 2, question 1 choice D must be a non-empty string.");

console.log(`\n${checks - failures}/${checks} checks passed.`);
if (failures) process.exitCode = 1;

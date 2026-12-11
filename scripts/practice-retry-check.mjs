import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const MODULE_URL = pathToFileURL(new URL("../src/utils/practiceRetry.js", import.meta.url).pathname.replace(/^\//, "")).href;
const {
  countResolved,
  createPracticeTracker,
  markRetryServed,
  recordPracticeOutcome
} = await import(MODULE_URL);

const question = { id: "q1", topic: "Networking" };
let tracker = createPracticeTracker();

tracker = recordPracticeOutcome(tracker, question, false, false, 0, "wrong");
assert.equal(countResolved(tracker), 0);
assert.equal(tracker.stats.q1.firstTryCorrect, false);
assert.equal(tracker.stats.q1.correctRetryStreak, 0);
assert.equal(tracker.pending.length, 1);

tracker = markRetryServed(tracker, question.id, question.topic);
tracker = recordPracticeOutcome(tracker, question, true, true, 4, "right");
assert.equal(countResolved(tracker), 0);
assert.equal(tracker.stats.q1.correctRetryStreak, 1);
assert.equal(tracker.pending.length, 1);
assert.ok(tracker.pending[0].eligibleAt >= 7 && tracker.pending[0].eligibleAt <= 9);

tracker = markRetryServed(tracker, question.id, question.topic);
tracker = recordPracticeOutcome(tracker, question, false, true, 8, "wrong");
assert.equal(tracker.stats.q1.correctRetryStreak, 0);
assert.equal(tracker.stats.q1.resolved, false);
assert.equal(tracker.pending.length, 1);

tracker = markRetryServed(tracker, question.id, question.topic);
tracker = recordPracticeOutcome(tracker, question, true, true, 12, "right");
tracker = markRetryServed(tracker, question.id, question.topic);
tracker = recordPracticeOutcome(tracker, question, true, true, 16, "right");
assert.equal(tracker.stats.q1.correctRetryStreak, 2);
assert.equal(countResolved(tracker), 0);
assert.equal(tracker.pending.length, 1);

tracker = markRetryServed(tracker, question.id, question.topic);
tracker = recordPracticeOutcome(tracker, question, true, true, 20, "right");
assert.equal(tracker.stats.q1.correctRetryStreak, 3);
assert.equal(tracker.stats.q1.mastered, true);
assert.equal(countResolved(tracker), 1);
assert.equal(tracker.pending.length, 0);
assert.equal(tracker.stats.q1.firstTryAnswer, "wrong");

let firstTryCorrect = createPracticeTracker();
firstTryCorrect = recordPracticeOutcome(firstTryCorrect, question, true, false, 0, "right");
assert.equal(countResolved(firstTryCorrect), 1);
assert.equal(firstTryCorrect.stats.q1.mastered, true);
assert.equal(firstTryCorrect.pending.length, 0);

let resumedTracker = {
  ...createPracticeTracker(),
  stats: {
    q1: { incorrectCount: 1, correctCount: 0, retryCount: 1, mastered: false, resolved: false, everMissed: true, topic: "Networking" }
  }
};
resumedTracker = markRetryServed(resumedTracker, question.id, question.topic);
resumedTracker = recordPracticeOutcome(resumedTracker, question, true, true, 3, "right");
assert.equal(resumedTracker.stats.q1.correctRetryStreak, 1);
assert.equal(resumedTracker.pending.length, 1);

console.log("Practice retry checks passed.");

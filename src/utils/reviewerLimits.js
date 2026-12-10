export const MAX_REVIEWER_QUESTIONS = 150;

export function getReviewerQuestionCountRange(totalQuestions) {
  const parsedTotal = Number(totalQuestions);
  const total = Number.isFinite(parsedTotal) ? Math.max(0, Math.floor(parsedTotal)) : 0;
  const minimum = Math.min(10, total);
  const maximum = Math.max(minimum, Math.min(MAX_REVIEWER_QUESTIONS, total));

  return { minimum, maximum };
}

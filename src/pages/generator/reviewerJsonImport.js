import { validateReviewer } from "../../data/reviewerRegistry.js";
import { MAX_REVIEWER_QUESTIONS, normalizeReviewerJson, slugify } from "./generatorShared.js";

const QUESTION_TYPES = ["multiple_choice", "identification", "true_false", "flashcard"];
const DIFFICULTIES = ["easy", "medium", "hard"];
const STYLES = ["scenario", "direct"];
const MAX_IMPORT_REVIEWERS = 50;

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getReviewerList(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed?.reviewers)) return parsed.reviewers;
  if (isRecord(parsed) && Array.isArray(parsed.questions)) return [parsed];
  throw new Error("JSON must contain a reviewer object, a list of reviewers, or a { \"reviewers\": [...] } object.");
}

function requireText(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} must be a non-empty string.`);
  }
}

function validateSourceReviewer(reviewer, index) {
  const label = `Reviewer ${index + 1}`;

  if (!isRecord(reviewer)) throw new Error(`${label} must be an object.`);
  requireText(reviewer.title, `${label} title`);
  requireText(reviewer.subject, `${label} subject`);

  if (!Array.isArray(reviewer.questions) || !reviewer.questions.length) {
    throw new Error(`${label} must contain at least one question.`);
  }
  if (reviewer.questions.length > MAX_REVIEWER_QUESTIONS) {
    throw new Error(`${label} has ${reviewer.questions.length} questions; split it into reviewers with no more than ${MAX_REVIEWER_QUESTIONS} each.`);
  }
  if (reviewer.questionCount !== undefined && reviewer.questionCount !== reviewer.questions.length) {
    throw new Error(`${label} questionCount must match its questions array.`);
  }
  if (reviewer.questionType !== undefined && !QUESTION_TYPES.includes(reviewer.questionType)) {
    throw new Error(`${label} has an unsupported questionType.`);
  }

  reviewer.questions.forEach((question, questionIndex) => {
    const questionLabel = `${label}, question ${questionIndex + 1}`;

    if (!isRecord(question)) throw new Error(`${questionLabel} must be an object.`);
    const type = question.type || reviewer.questionType || "multiple_choice";
    if (!QUESTION_TYPES.includes(type)) throw new Error(`${questionLabel} has an unsupported type.`);
    requireText(question.question, `${questionLabel} question`);
    requireText(question.topic, `${questionLabel} topic`);
    requireText(question.explanation, `${questionLabel} explanation`);

    if (question.difficulty !== undefined && !DIFFICULTIES.includes(question.difficulty)) {
      throw new Error(`${questionLabel} has an unsupported difficulty.`);
    }
    if (question.style !== undefined && !STYLES.includes(question.style)) {
      throw new Error(`${questionLabel} has an unsupported style.`);
    }

    if (type === "multiple_choice" || type === "true_false") {
      const answerKeys = type === "true_false" ? ["A", "B"] : ["A", "B", "C", "D"];
      if (!isRecord(question.choices)) throw new Error(`${questionLabel} must contain a choices object.`);
      answerKeys.forEach((key) => requireText(question.choices[key], `${questionLabel} choice ${key}`));
      if (!answerKeys.includes(question.correctAnswer)) {
        throw new Error(`${questionLabel} correctAnswer must be one of ${answerKeys.join(", ")}.`);
      }
      if (question.answerText !== question.choices[question.correctAnswer]) {
        throw new Error(`${questionLabel} answerText must exactly match its correct choice.`);
      }
    } else {
      if (question.correctAnswer !== "TEXT") {
        throw new Error(`${questionLabel} correctAnswer must be TEXT.`);
      }
      requireText(question.answerText, `${questionLabel} answerText`);
    }
  });
}

export function parseReviewerJsonImport(rawText, {
  uniqueToken = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
} = {}) {
  let parsed;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }

  const sourceReviewers = getReviewerList(parsed);
  if (!sourceReviewers.length) throw new Error("The JSON file contains no reviewers.");
  if (sourceReviewers.length > MAX_IMPORT_REVIEWERS) {
    throw new Error(`Import up to ${MAX_IMPORT_REVIEWERS} reviewers at a time.`);
  }

  return sourceReviewers.map((sourceReviewer, index) => {
    validateSourceReviewer(sourceReviewer, index);

    const reviewer = normalizeReviewerJson(sourceReviewer);
    const titleSlug = slugify(reviewer.title) || "reviewer";
    reviewer.reviewerId = `${titleSlug}-import-${uniqueToken}-${index + 1}`;

    const validation = validateReviewer(reviewer);
    if (!validation.isValid) {
      throw new Error(`Reviewer ${index + 1} is invalid: ${validation.errors[0] || "check the reviewer fields."}`);
    }

    return reviewer;
  });
}

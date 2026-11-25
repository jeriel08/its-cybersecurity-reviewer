import "server-only";
import { randomInt } from "node:crypto";
import type { AnswerSourceType, Json, QuizMode, Tables } from "@/lib/supabase/database.types";

type QuestionRow = Tables<"questions">;
type TermRow = Tables<"terms">;

export interface GeneratedAttemptAnswer {
  position: number;
  source_type: AnswerSourceType;
  question_id: string | null;
  term_id: string | null;
  category: string;
  prompt: string;
  options: string[];
  correct_option_index: number;
}

const TERMS_CATEGORY = "TERMS & FRAMEWORKS";

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function parseJsonStringArray(raw: Json): string[] {
  if (!Array.isArray(raw)) {
    throw new Error("Expected JSON array for quiz options");
  }
  return raw.map((item) => String(item));
}

function buildQuestionItem(row: QuestionRow): Omit<GeneratedAttemptAnswer, "position"> {
  const originalOptions = parseJsonStringArray(row.options);
  if (originalOptions.length !== 4) {
    throw new Error(`Question ${row.item_number} must have 4 options`);
  }

  const tagged = originalOptions.map((text, idx) => ({
    text,
    isCorrect: idx === row.correct_option_index,
  }));
  const shuffled = shuffleArray(tagged);
  const correctIndex = shuffled.findIndex((opt) => opt.isCorrect);

  return {
    source_type: "question",
    question_id: row.id,
    term_id: null,
    category: row.category,
    prompt: row.question_text,
    options: shuffled.map((opt) => opt.text),
    correct_option_index: correctIndex,
  };
}

function buildTermItem(
  row: TermRow,
  allTerms: readonly TermRow[]
): Omit<GeneratedAttemptAnswer, "position"> {
  const templateIndex = randomInt(3);

  let prompt: string;
  let field: "term" | "purpose" | "full_name";

  if (templateIndex === 0) {
    prompt = `Which cybersecurity law, standard, or organization is primarily focused on "${row.purpose}"?`;
    field = "term";
  } else if (templateIndex === 1) {
    prompt = `What is the main purpose or focus area of ${row.term} (${row.full_name})?`;
    field = "purpose";
  } else {
    prompt = `What does the cybersecurity term "${row.term}" stand for?`;
    field = "full_name";
  }

  const correctValue = row[field];
  const seen = new Set<string>([correctValue]);
  const distractorPool: string[] = [];

  for (const candidate of shuffleArray(allTerms)) {
    if (candidate.id === row.id) continue;
    const val = candidate[field];
    if (!seen.has(val)) {
      seen.add(val);
      distractorPool.push(val);
      if (distractorPool.length === 3) break;
    }
  }

  if (distractorPool.length < 3) {
    throw new Error(`Not enough distinct distractors to build question for term ${row.term}`);
  }

  const tagged = [
    { text: correctValue, isCorrect: true },
    ...distractorPool.map((text) => ({ text, isCorrect: false })),
  ];
  const shuffled = shuffleArray(tagged);
  const correctIndex = shuffled.findIndex((opt) => opt.isCorrect);

  return {
    source_type: "term",
    question_id: null,
    term_id: row.id,
    category: TERMS_CATEGORY,
    prompt,
    options: shuffled.map((opt) => opt.text),
    correct_option_index: correctIndex,
  };
}

export function generateQuizItems(
  questions: readonly QuestionRow[],
  terms: readonly TermRow[],
  mode: QuizMode
): GeneratedAttemptAnswer[] {
  if (mode === "terms_only") {
    const selectedTerms = shuffleArray(terms);
    return selectedTerms.map((term, idx) => ({
      position: idx + 1,
      ...buildTermItem(term, terms),
    }));
  }

  if (mode === "questions_only") {
    const selectedQuestions = shuffleArray(questions).slice(0, Math.min(50, questions.length));
    return selectedQuestions.map((q, idx) => ({
      position: idx + 1,
      ...buildQuestionItem(q),
    }));
  }

  const combinedPool: Array<
    { kind: "question"; row: QuestionRow } | { kind: "term"; row: TermRow }
  > = [
    ...questions.map((row) => ({ kind: "question" as const, row })),
    ...terms.map((row) => ({ kind: "term" as const, row })),
  ];

  const selected = shuffleArray(combinedPool).slice(0, Math.min(50, combinedPool.length));

  return selected.map((entry, idx) => ({
    position: idx + 1,
    ...(entry.kind === "question"
      ? buildQuestionItem(entry.row)
      : buildTermItem(entry.row, terms)),
  }));
}

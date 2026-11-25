import type { AnswerSourceType, QuizMode, QuizStatus } from "@/lib/supabase/database.types";

export interface QuizQuestionItem {
  id: string;
  position: number;
  sourceType: AnswerSourceType;
  category: string;
  prompt: string;
  options: string[];
  selectedOptionIndex: number | null;
  isFlagged: boolean;
}

export interface ReviewedAnswerItem extends QuizQuestionItem {
  correctOptionIndex: number;
  isCorrect: boolean;
}

export interface QuizAttemptSummary {
  id: string;
  mode: QuizMode;
  totalQuestions: number;
  score: number | null;
  status: QuizStatus;
  invalidationReason?: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface CategoryPerformance {
  category: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface TermEntry {
  id: string;
  term: string;
  fullName: string;
  purpose: string;
}

export function formatQuizModeLabel(mode: string): string {
  switch (mode) {
    case "mixed":
      return "Mixed 50";
    case "questions_only":
      return "Questions 50";
    case "terms_only":
      return "Terms Drill";
    default:
      return mode;
  }
}

export function getQuizDurationMinutes(mode: string): number {
  return mode === "terms_only" ? 25 : 50;
}

export function getQuizDurationSeconds(mode: string): number {
  return getQuizDurationMinutes(mode) * 60;
}

export function getQuizExpiresAtMs(startedAt: string, mode: string): number {
  return new Date(startedAt).getTime() + getQuizDurationSeconds(mode) * 1000;
}

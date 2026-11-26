"use client";

import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Clock,
  Maximize2,
  ShieldAlert,
} from "lucide-react";
import { formatQuizModeLabel } from "@/lib/quiz/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function QuizStartScreen({
  mode,
  totalQuestions,
  durationMinutes,
  showFullscreenCopy,
  entryError,
  onStartExam,
}: {
  mode: string;
  totalQuestions: number;
  durationMinutes: number;
  showFullscreenCopy: boolean;
  entryError: string | null;
  onStartExam: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 exam-protected select-none">
      <Card className="border-primary/20">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{formatQuizModeLabel(mode)}</Badge>
            <Badge variant="outline">{totalQuestions} Questions</Badge>
            <Badge variant="outline">{durationMinutes} min limit</Badge>
          </div>
          <CardTitle className="text-2xl">Exam Mode Ready</CardTitle>
          <CardDescription>
            Review the proctoring rules before entering the quiz:
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <ul className="space-y-2.5 rounded-lg border bg-muted/40 p-4 text-sm text-foreground/90">
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                You have <strong>{durationMinutes} minutes</strong> to complete
                this quiz. When time expires, it submits automatically and any
                remaining items stay unanswered.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Highlighting, copying, pasting, and right-clicking are disabled
                throughout the quiz.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Maximize2 className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {showFullscreenCopy
                  ? "The quiz runs locked in Fullscreen Mode. Exiting fullscreen or switching tabs/apps starts a 30-second countdown."
                  : "Your mobile browser does not support Fullscreen API, so Focused Mode is active. Switching tabs or apps starts a 30-second countdown."}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
              <span>
                If you do not return within 30 seconds, this quiz attempt is
                automatically marked <strong>Invalidated</strong>.
              </span>
            </li>
          </ul>

          {entryError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{entryError}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={onStartExam}
            >
              <Maximize2 className="size-4" />
              {showFullscreenCopy
                ? "Enter Fullscreen & Start Quiz"
                : "Start Focused Quiz"}
            </Button>

            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link href="/">
                <ArrowLeft className="size-4" />
                Return to Dashboard
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

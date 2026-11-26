import Link from "next/link";

export function AppFooter() {
  return (
    <footer className="border-t bg-muted/20">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-3 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        <p className="leading-relaxed">
          <span className="font-semibold text-foreground/90">
            Practice Disclaimer:
          </span>{" "}
          This unofficial student-made reviewer is for practice only. Questions
          and terms are not guaranteed to appear on the actual ITS Certification
          Exam and are not affiliated with Certiport, Pearson, or the University
          of Mindanao.
        </p>

        <div className="flex shrink-0 flex-wrap items-center gap-4">
          <Link
            href="/terms-of-use"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            Terms &amp; Disclaimer
          </Link>
          <Link
            href="/privacy"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}

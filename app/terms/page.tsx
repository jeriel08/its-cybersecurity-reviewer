import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppHeader } from "@/components/app-header";
import { TermsStudio } from "@/components/terms/terms-studio";
import { Skeleton } from "@/components/ui/skeleton";
import type { TermEntry } from "@/lib/quiz/types";
import { createClient } from "@/lib/supabase/server";

function TermsSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b bg-background" />
      <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </main>
    </div>
  );
}

async function TermsPageContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: termRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .single(),
    supabase
      .from("terms")
      .select("id, term, full_name, purpose")
      .order("term", { ascending: true }),
  ]);

  const terms: TermEntry[] = (termRows ?? []).map((row) => ({
    id: row.id,
    term: row.term,
    fullName: row.full_name,
    purpose: row.purpose,
  }));

  const displayName =
    profile?.display_name ?? user.email?.split("@")[0] ?? "Student";

  return (
    <div className="min-h-screen bg-background">
      <AppHeader displayName={displayName} activeNav="terms" />
      <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Terms &amp; Frameworks Studio
          </h1>
          <p className="text-sm text-muted-foreground">
            Study all {terms.length} cybersecurity regulations, standards, and
            organizations via searchable glossary or flashcards.
          </p>
        </div>

        <TermsStudio terms={terms} />
      </main>
    </div>
  );
}

export default function TermsPage() {
  return (
    <Suspense fallback={<TermsSkeleton />}>
      <TermsPageContent />
    </Suspense>
  );
}

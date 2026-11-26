import { Suspense } from "react";
import { redirect } from "next/navigation";
import { TermsStudio } from "@/components/terms/terms-studio";
import { Skeleton } from "@/components/ui/skeleton";
import { getCachedTermsData } from "@/lib/data/cached";

function TermsGridSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </div>
  );
}

async function TermsPageContent() {
  const terms = await getCachedTermsData();

  if (!terms) {
    redirect("/login");
  }

  return <TermsStudio terms={terms} />;
}

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Terms &amp; Frameworks Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Study all 17 cybersecurity regulations, standards, and organizations
          via searchable glossary or flashcards.
        </p>
      </div>

      <Suspense fallback={<TermsGridSkeleton />}>
        <TermsPageContent />
      </Suspense>
    </main>
  );
}

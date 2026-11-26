import { Suspense } from "react";
import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { AppNavLinks } from "@/components/app-nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getCachedUserDisplayName } from "@/lib/data/cached";

async function HeaderUserName() {
  const displayName = await getCachedUserDisplayName();
  if (!displayName) {
    return null;
  }

  return (
    <span className="hidden max-w-44 truncate text-sm text-muted-foreground lg:inline">
      {displayName}
    </span>
  );
}

export function AppHeader({
  displayName,
  minimal = false,
}: {
  displayName?: string | null;
  minimal?: boolean;
}) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 md:gap-6">
          {minimal ? (
            <div className="flex min-w-0 items-center gap-2 font-semibold tracking-tight">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" />
              </span>
              <span className="hidden truncate sm:inline">
                ITS Cybersecurity Reviewer
              </span>
              <span className="truncate sm:hidden">ITS Reviewer</span>
            </div>
          ) : (
            <Link
              href="/"
              prefetch={true}
              className="flex min-w-0 items-center gap-2 font-semibold tracking-tight"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" />
              </span>
              <span className="hidden truncate sm:inline">
                ITS Cybersecurity Reviewer
              </span>
              <span className="truncate sm:hidden">ITS Reviewer</span>
            </Link>
          )}

          {!minimal && <AppNavLinks />}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {minimal ? (
            displayName && (
              <span className="hidden max-w-44 truncate text-sm text-muted-foreground lg:inline">
                {displayName}
              </span>
            )
          ) : (
            <Suspense fallback={null}>
              <HeaderUserName />
            </Suspense>
          )}
          <ThemeToggle />
          {!minimal && (
            <form action={signOut}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </form>
          )}
        </div>
      </div>

      {!minimal && <AppNavLinks mobile />}
    </header>
  );
}

import Link from "next/link";
import { BookOpen, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function AppHeader({
  displayName,
  activeNav,
  minimal = false,
}: {
  displayName?: string | null;
  activeNav?: "dashboard" | "terms";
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
              <span className="truncate hidden sm:inline">
                ITS Cybersecurity Reviewer
              </span>
              <span className="truncate sm:hidden">ITS Reviewer</span>
            </div>
          ) : (
            <Link
              href="/"
              className="flex min-w-0 items-center gap-2 font-semibold tracking-tight"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="size-4" />
              </span>
              <span className="truncate hidden sm:inline">
                ITS Cybersecurity Reviewer
              </span>
              <span className="truncate sm:hidden">ITS Reviewer</span>
            </Link>
          )}

          {!minimal && (
            <nav className="hidden items-center gap-1 md:flex">
              <Button
                asChild
                variant={activeNav === "dashboard" ? "secondary" : "ghost"}
                size="sm"
              >
                <Link href="/">
                  <LayoutDashboard className="size-4" />
                  <span>Dashboard</span>
                </Link>
              </Button>
              <Button
                asChild
                variant={activeNav === "terms" ? "secondary" : "ghost"}
                size="sm"
              >
                <Link href="/terms">
                  <BookOpen className="size-4" />
                  <span>Terms &amp; Flashcards</span>
                </Link>
              </Button>
            </nav>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {displayName && (
            <span className="hidden max-w-44 truncate text-sm text-muted-foreground lg:inline">
              {displayName}
            </span>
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

      {!minimal && (
        <nav className="mx-auto flex max-w-6xl items-center gap-1 border-t px-3 py-1.5 md:hidden">
          <Button
            asChild
            variant={activeNav === "dashboard" ? "secondary" : "ghost"}
            size="sm"
            className="flex-1"
          >
            <Link href="/">
              <LayoutDashboard className="size-4" />
              <span>Dashboard</span>
            </Link>
          </Button>
          <Button
            asChild
            variant={activeNav === "terms" ? "secondary" : "ghost"}
            size="sm"
            className="flex-1"
          >
            <Link href="/terms">
              <BookOpen className="size-4" />
              <span>Terms &amp; Flashcards</span>
            </Link>
          </Button>
        </nav>
      )}
    </header>
  );
}

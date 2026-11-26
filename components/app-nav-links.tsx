"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

function AppNavLinksMarkup({
  mobile,
  isDashboard,
  isTerms,
}: {
  mobile: boolean;
  isDashboard: boolean;
  isTerms: boolean;
}) {
  if (mobile) {
    return (
      <nav className="mx-auto flex max-w-6xl items-center gap-1 border-t px-3 py-1.5 md:hidden">
        <Button
          asChild
          variant={isDashboard ? "secondary" : "ghost"}
          size="sm"
          className="flex-1"
        >
          <Link href="/" prefetch={true}>
            <LayoutDashboard className="size-4" />
            <span>Dashboard</span>
          </Link>
        </Button>
        <Button
          asChild
          variant={isTerms ? "secondary" : "ghost"}
          size="sm"
          className="flex-1"
        >
          <Link href="/terms" prefetch={true}>
            <BookOpen className="size-4" />
            <span>Terms &amp; Flashcards</span>
          </Link>
        </Button>
      </nav>
    );
  }

  return (
    <nav className="hidden items-center gap-1 md:flex">
      <Button
        asChild
        variant={isDashboard ? "secondary" : "ghost"}
        size="sm"
      >
        <Link href="/" prefetch={true}>
          <LayoutDashboard className="size-4" />
          <span>Dashboard</span>
        </Link>
      </Button>
      <Button
        asChild
        variant={isTerms ? "secondary" : "ghost"}
        size="sm"
      >
        <Link href="/terms" prefetch={true}>
          <BookOpen className="size-4" />
          <span>Terms &amp; Flashcards</span>
        </Link>
      </Button>
    </nav>
  );
}

function AppNavLinksWithPath({ mobile }: { mobile: boolean }) {
  const pathname = usePathname();
  const isDashboard = pathname === "/";
  const isTerms = pathname.startsWith("/terms");

  return (
    <AppNavLinksMarkup
      mobile={mobile}
      isDashboard={isDashboard}
      isTerms={isTerms}
    />
  );
}

export function AppNavLinks({ mobile = false }: { mobile?: boolean }) {
  return (
    <Suspense
      fallback={
        <AppNavLinksMarkup
          mobile={mobile}
          isDashboard={false}
          isTerms={false}
        />
      }
    >
      <AppNavLinksWithPath mobile={mobile} />
    </Suspense>
  );
}

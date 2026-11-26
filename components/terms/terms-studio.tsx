"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  Shuffle,
} from "lucide-react";
import type { TermEntry } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function clientShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function TermsStudio({ terms }: { terms: TermEntry[] }) {
  const [search, setSearch] = useState("");
  const [deck, setDeck] = useState<TermEntry[]>(terms);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [termFirst, setTermFirst] = useState(true);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(() => new Set());
  const [activeTab, setActiveTab] = useState("glossary");

  const filteredTerms = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return terms;
    return terms.filter(
      (item) =>
        item.term.toLowerCase().includes(query) ||
        item.fullName.toLowerCase().includes(query) ||
        item.purpose.toLowerCase().includes(query)
    );
  }, [search, terms]);

  const currentCard = deck[cardIndex];
  const masteredPct =
    deck.length > 0 ? Math.round((masteredIds.size / deck.length) * 100) : 0;

  const goNext = useCallback(() => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1) % deck.length);
  }, [deck.length]);

  const goPrev = useCallback(() => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev - 1 + deck.length) % deck.length);
  }, [deck.length]);

  useEffect(() => {
    if (activeTab !== "flashcards") return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, goNext, goPrev]);

  function handleShuffleDeck() {
    setDeck(clientShuffle(terms));
    setCardIndex(0);
    setIsFlipped(false);
  }

  function handleMarkMastered(mastered: boolean) {
    if (!currentCard) return;
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (mastered) {
        next.add(currentCard.id);
      } else {
        next.delete(currentCard.id);
      }
      return next;
    });
    goNext();
  }

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-fit">
          <TabsTrigger value="glossary">Glossary ({terms.length})</TabsTrigger>
          <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
        </TabsList>

        {activeTab === "glossary" && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search terms, laws, purpose..."
              className="pl-9"
            />
          </div>
        )}
      </div>

      <TabsContent value="glossary" className="space-y-4">
        {filteredTerms.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            No terms match &ldquo;{search}&rdquo;.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTerms.map((item) => (
              <Card key={item.id} className="h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="text-sm font-semibold">
                      {item.term}
                    </Badge>
                  </div>
                  <CardTitle className="pt-1 text-base leading-snug">
                    {item.fullName}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed text-foreground/80">
                    {item.purpose}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="flashcards" className="space-y-6">
        {currentCard && (
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="space-y-1">
                <span className="text-sm font-medium">
                  Mastered {masteredIds.size} of {deck.length}
                </span>
                <Progress value={masteredPct} className="h-2 w-full sm:w-48" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTermFirst((prev) => !prev);
                    setIsFlipped(false);
                  }}
                >
                  <ArrowLeftRight className="size-3.5" />
                  {termFirst ? "Term → Definition" : "Definition → Term"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleShuffleDeck}
                >
                  <Shuffle className="size-3.5" />
                  Shuffle
                </Button>

                {masteredIds.size > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setMasteredIds(new Set())}
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </Button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              className={cn(
                "flex min-h-60 w-full flex-col items-center justify-center gap-4 rounded-2xl border bg-card p-5 text-center shadow-xs transition-all hover:border-primary/40 cursor-pointer sm:min-h-72 sm:p-8"
              )}
            >
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Badge variant="outline">
                  Card {cardIndex + 1} of {deck.length}
                </Badge>
                <Badge variant="secondary">
                  {isFlipped ? "Answer" : "Prompt"}
                </Badge>
                {masteredIds.has(currentCard.id) && (
                  <Badge variant="success">Mastered</Badge>
                )}
              </div>

              {termFirst ? (
                isFlipped ? (
                  <div className="space-y-2 break-words">
                    <p className="text-lg font-semibold sm:text-xl">
                      {currentCard.fullName}
                    </p>
                    <p className="text-sm text-muted-foreground sm:text-base">
                      {currentCard.purpose}
                    </p>
                  </div>
                ) : (
                  <p className="text-2xl font-bold tracking-tight break-words sm:text-4xl">
                    {currentCard.term}
                  </p>
                )
              ) : isFlipped ? (
                <div className="space-y-2 break-words">
                  <p className="text-2xl font-bold tracking-tight sm:text-4xl">
                    {currentCard.term}
                  </p>
                  <p className="text-sm text-muted-foreground sm:text-base">
                    {currentCard.fullName}
                  </p>
                </div>
              ) : (
                <p className="text-lg font-medium leading-relaxed break-words sm:text-xl">
                  {currentCard.purpose}
                </p>
              )}

              <span className="text-xs text-muted-foreground">
                Tap card or press Space to flip
              </span>
            </button>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid grid-cols-2 gap-2 sm:order-2 sm:flex">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleMarkMastered(false)}
                >
                  Review Again
                </Button>
                <Button
                  type="button"
                  onClick={() => handleMarkMastered(true)}
                >
                  <Check className="size-4" />
                  Got It
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:contents">
                <Button
                  type="button"
                  variant="outline"
                  onClick={goPrev}
                  className="sm:order-1"
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={goNext}
                  className="sm:order-3"
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}

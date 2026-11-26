import type { CategoryPerformance } from "@/lib/quiz/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export function CategoryPerformanceCard({
  categoryStats,
}: {
  categoryStats: CategoryPerformance[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Performance by Category</CardTitle>
        <CardDescription>
          Domains sorted from lowest to highest accuracy in this attempt.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {categoryStats.map((cat) => (
            <div key={cat.category} className="min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 flex-1 truncate font-medium">
                  {cat.category}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {cat.correct}/{cat.total} ({cat.accuracy}%)
                </span>
              </div>
              <Progress value={cat.accuracy} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

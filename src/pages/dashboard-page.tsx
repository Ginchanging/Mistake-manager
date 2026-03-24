import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookPlus, Clock3, RefreshCcw, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useProblemStore } from "@/store/problem-store";
import { useSettingsStore } from "@/store/settings-store";
import { formatDateTime, isProblemDueToday } from "@/lib/utils";
import { StatusChip } from "@/components/problems/status-chip";

export function DashboardPage() {
  const dashboard = useProblemStore((state) => state.dashboard);
  const problems = useProblemStore((state) => state.problems);
  const reviewReminderDays = useSettingsStore((state) => state.settings.reviewReminderDays);

  const dueToday = useMemo(
    () => problems.filter((problem) => isProblemDueToday(problem, reviewReminderDays)).slice(0, 8),
    [problems, reviewReminderDays],
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">总错题数</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{dashboard?.totalProblems ?? 0}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">今日待复习</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{dashboard?.todayDueCount ?? dueToday.length}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">最近新增</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{dashboard?.recentProblems.length ?? 0}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">快速入口</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/problems/new">
                <BookPlus className="mr-1 h-4 w-4" />
                新增错题
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">今日待复习</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link to="/problems">
                查看全部
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {!dueToday.length && <p className="text-sm text-muted-foreground">今天没有待复习任务，继续保持。</p>}
            {dueToday.map((problem) => (
              <Link
                key={problem.id}
                to={`/problems/${problem.id}`}
                className="block rounded-md border border-border/70 bg-muted/20 p-3 transition hover:border-cyan-400/40"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="font-medium">{problem.title}</p>
                  <StatusChip status={problem.status} />
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{problem.subject}</Badge>
                  <span className="inline-flex items-center gap-1">
                    <RefreshCcw className="h-3.5 w-3.5" />
                    复习 {problem.reviewCount} 次
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3.5 w-3.5" />
                    最近：{formatDateTime(problem.reviewedAt || problem.updatedAt)}
                  </span>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              最近新增
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(dashboard?.recentProblems ?? []).map((problem) => (
              <Link
                key={problem.id}
                to={`/problems/${problem.id}`}
                className="block rounded-md border border-border/60 px-3 py-2 text-sm transition hover:border-cyan-400/40"
              >
                <p className="line-clamp-1 font-medium">{problem.title}</p>
                <p className="text-xs text-muted-foreground">
                  {problem.subject} · {formatDateTime(problem.createdAt)}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


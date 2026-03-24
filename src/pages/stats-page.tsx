import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubjectPie, StatusBar, TrendArea } from "@/components/charts/distribution-charts";
import { useProblemStore } from "@/store/problem-store";

export function StatsPage() {
  const statistics = useProblemStore((state) => state.statistics);
  const loadStatistics = useProblemStore((state) => state.loadStatistics);
  const [days, setDays] = useState<7 | 30>(30);

  const trendData = useMemo(() => (days === 7 ? statistics?.trend7d ?? [] : statistics?.trend30d ?? []), [days, statistics]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">统计分析</h2>
        <div className="inline-flex gap-2">
          <Button
            variant={days === 7 ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setDays(7);
              void loadStatistics(7);
            }}
          >
            最近 7 天
          </Button>
          <Button
            variant={days === 30 ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setDays(30);
              void loadStatistics(30);
            }}
          >
            最近 30 天
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>科目分布</CardTitle>
          </CardHeader>
          <CardContent>{statistics ? <SubjectPie data={statistics.bySubject} /> : <p>暂无数据</p>}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>状态分布</CardTitle>
          </CardHeader>
          <CardContent>{statistics ? <StatusBar data={statistics.byStatus} /> : <p>暂无数据</p>}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>新增趋势</CardTitle>
        </CardHeader>
        <CardContent>{statistics ? <TrendArea data={trendData} /> : <p>暂无数据</p>}</CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>错因分布</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(statistics?.byErrorReason ?? []).map((item) => (
            <div key={item.reason} className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2 text-sm">
              <span>{item.reason}</span>
              <span className="font-semibold">{item.count}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}


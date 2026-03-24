import { Filter, RotateCcw, Search } from "lucide-react";
import type { ProblemFilter, ProblemStatus } from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface ProblemFiltersProps {
  filter: ProblemFilter;
  subjects: string[];
  statuses: ProblemStatus[];
  tags: string[];
  onChange: (patch: Partial<ProblemFilter>) => void;
  onReset: () => void;
  onApply: () => void;
}

export function ProblemFilters({
  filter,
  subjects,
  statuses,
  tags,
  onChange,
  onReset,
  onApply,
}: ProblemFiltersProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border/70 bg-card/80 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="搜索题干 / 备注 / 标签"
            value={filter.keyword ?? ""}
            onChange={(event) => onChange({ keyword: event.target.value })}
          />
        </div>
        <Button onClick={onApply}>
          <Filter className="mr-1 h-4 w-4" />
          应用筛选
        </Button>
        <Button variant="outline" onClick={onReset}>
          <RotateCcw className="mr-1 h-4 w-4" />
          重置
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <div className="space-y-1">
          <Label>科目</Label>
          <Select value={filter.subjects?.[0] ?? "all"} onValueChange={(value) => onChange({ subjects: value === "all" ? [] : [value] })}>
            <SelectTrigger>
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              {subjects.map((subject) => (
                <SelectItem key={subject} value={subject}>
                  {subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>状态</Label>
          <Select value={filter.status?.[0] ?? "all"} onValueChange={(value) => onChange({ status: value === "all" ? [] : [value as ProblemStatus] })}>
            <SelectTrigger>
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              {statuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>标签</Label>
          <Select value={filter.tags?.[0] ?? "all"} onValueChange={(value) => onChange({ tags: value === "all" ? [] : [value] })}>
            <SelectTrigger>
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              {tags.map((tag) => (
                <SelectItem key={tag} value={tag}>
                  {tag}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>日期起始</Label>
          <Input
            type="date"
            value={filter.dateRange?.from ?? ""}
            onChange={(event) =>
              onChange({
                dateRange: {
                  ...filter.dateRange,
                  from: event.target.value || undefined,
                },
              })
            }
          />
        </div>

        <div className="space-y-1">
          <Label>日期截止</Label>
          <Input
            type="date"
            value={filter.dateRange?.to ?? ""}
            onChange={(event) =>
              onChange({
                dateRange: {
                  ...filter.dateRange,
                  to: event.target.value || undefined,
                },
              })
            }
          />
        </div>

        <div className="space-y-2 pt-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={!!filter.withImages}
              onCheckedChange={(checked) => onChange({ withImages: checked === true })}
            />
            有图片
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={!!filter.withAIExplanation}
              onCheckedChange={(checked) => onChange({ withAIExplanation: checked === true })}
            />
            已有 AI 解析
          </label>
        </div>
      </div>
    </div>
  );
}


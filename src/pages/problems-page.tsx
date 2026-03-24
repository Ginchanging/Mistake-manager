import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Grid3X3, List, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useProblemStore } from "@/store/problem-store";
import { useSettingsStore } from "@/store/settings-store";
import { ProblemFilters } from "@/components/problems/problem-filters";
import { ProblemCard } from "@/components/problems/problem-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BatchOCRImporter } from "@/components/problems/batch-ocr-importer";

type ViewMode = "card" | "list";

export function ProblemsPage() {
  const {
    problems,
    tags,
    filter,
    selectedIds,
    setFilter,
    resetFilter,
    loadProblems,
    deleteProblem,
    toggleSelect,
    batchDelete,
    batchUpdateStatus,
    createProblem,
  } = useProblemStore();
  const subjects = useSettingsStore((state) => state.settings.subjectOptions);
  const statuses = useSettingsStore((state) => state.settings.statusOptions);
  const [viewMode, setViewMode] = useState<ViewMode>("card");

  useEffect(() => {
    void loadProblems(filter);
  }, [filter, loadProblems]);

  const hasSelection = selectedIds.length > 0;

  const listRows = useMemo(
    () =>
      problems.map((problem) => (
        <tr key={problem.id} className="border-b border-border/50 text-sm">
          <td className="px-2 py-2">
            <input type="checkbox" checked={selectedIds.includes(problem.id)} onChange={() => toggleSelect(problem.id)} />
          </td>
          <td className="px-2 py-2">
            <Link to={`/problems/${problem.id}`} className="font-medium hover:underline">
              {problem.title}
            </Link>
          </td>
          <td className="px-2 py-2">{problem.subject}</td>
          <td className="px-2 py-2">{problem.status}</td>
          <td className="px-2 py-2">{problem.tags.join(", ") || "-"}</td>
          <td className="px-2 py-2">
            <Button size="sm" variant="outline" asChild>
              <Link to={`/problems/${problem.id}/edit`}>编辑</Link>
            </Button>
          </td>
        </tr>
      )),
    [problems, selectedIds, toggleSelect],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <Button variant={viewMode === "card" ? "default" : "outline"} size="icon" onClick={() => setViewMode("card")}>
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <Button variant={viewMode === "list" ? "default" : "outline"} size="icon" onClick={() => setViewMode("list")}>
            <List className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild>
            <Link to="/problems/new">
              <Plus className="mr-1 h-4 w-4" />
              新增错题
            </Link>
          </Button>
          <Button variant="destructive" disabled={!hasSelection} onClick={() => void batchDelete()}>
            <Trash2 className="mr-1 h-4 w-4" />
            批量删除
          </Button>
          <Select onValueChange={(value) => void batchUpdateStatus(value as (typeof statuses)[number])}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={hasSelection ? "批量改状态" : "先选择条目"} />
            </SelectTrigger>
            <SelectContent>
              {statuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ProblemFilters
        filter={filter}
        subjects={subjects}
        statuses={statuses}
        tags={tags}
        onChange={(patch) => setFilter(patch)}
        onApply={() => void loadProblems(filter)}
        onReset={() => {
          resetFilter();
          void loadProblems();
        }}
      />

      <BatchOCRImporter
        defaultSubject={subjects[0] ?? "数学"}
        onImport={async (drafts) => {
          for (const draft of drafts) {
            await createProblem(draft);
          }
          toast.success("批量导入完成");
        }}
      />

      {viewMode === "card" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {problems.map((problem) => (
            <ProblemCard
              key={problem.id}
              problem={problem}
              selected={selectedIds.includes(problem.id)}
              onToggleSelected={toggleSelect}
              onDelete={(id) => {
                void deleteProblem(id);
                toast.success("已删除");
              }}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-3">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="px-2 py-2">选</th>
                  <th className="px-2 py-2">标题</th>
                  <th className="px-2 py-2">科目</th>
                  <th className="px-2 py-2">状态</th>
                  <th className="px-2 py-2">标签</th>
                  <th className="px-2 py-2">操作</th>
                </tr>
              </thead>
              <tbody>{listRows}</tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock3, RefreshCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MathMarkdown } from "@/components/problems/math-markdown";
import { StatusChip } from "@/components/problems/status-chip";
import { AIProblemPanel } from "@/components/ai/ai-panel";
import { problemService } from "@/services/problem-service";
import type { Problem } from "@/types";
import { useProblemStore } from "@/store/problem-store";
import { useSettingsStore } from "@/store/settings-store";
import { formatDateTime } from "@/lib/utils";

export function ProblemDetailPage() {
  const params = useParams();
  const navigate = useNavigate();
  const statuses = useSettingsStore((state) => state.settings.statusOptions);
  const { deleteProblem, updateProblem, incrementReview } = useProblemStore();
  const [problem, setProblem] = useState<Problem | null>(null);

  const problemId = params.id ?? "";

  useEffect(() => {
    let active = true;
    const load = async () => {
      const data = await problemService.getProblem(problemId);
      if (active) setProblem(data);
    };
    void load();
    return () => {
      active = false;
    };
  }, [problemId]);

  if (!problem) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">未找到该错题</CardContent>
      </Card>
    );
  }

  const updateStatus = async (status: string) => {
      const next = { ...problem, status: status as Problem["status"] };
      await updateProblem(problem.id, {
        subject: next.subject,
        title: next.title,
        questionText: next.questionText,
      answerText: next.answerText,
      analysisText: next.analysisText,
      notes: next.notes,
      myThoughts: next.myThoughts,
      errorSummary: next.errorSummary,
      correctSummary: next.correctSummary,
      status: next.status,
      errorReason: next.errorReason,
        tags: next.tags,
        imagePaths: next.imagePaths,
        ocrRawText: next.ocrRawText,
        aiExplanation: next.aiExplanation,
      });
    setProblem(next);
    toast.success("状态已更新");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" asChild>
          <Link to="/problems">
            <ArrowLeft className="mr-1 h-4 w-4" />
            返回列表
          </Link>
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to={`/problems/${problem.id}/edit`}>编辑</Link>
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              void deleteProblem(problem.id);
              toast.success("已删除");
              navigate("/problems");
            }}
          >
            <Trash2 className="mr-1 h-4 w-4" />
            删除
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>{problem.title}</CardTitle>
            <StatusChip status={problem.status} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">{problem.subject}</Badge>
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3.5 w-3.5" />
              创建：{formatDateTime(problem.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <RefreshCcw className="h-3.5 w-3.5" />
              复习：{problem.reviewCount} 次
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-border/60 p-3">
              <h3 className="text-sm font-semibold">题干</h3>
              <MathMarkdown content={problem.questionText} />
            </div>
            <div className="space-y-3 rounded-lg border border-border/60 p-3">
              <h3 className="text-sm font-semibold">答案与解析</h3>
              <MathMarkdown content={`### 答案\n${problem.answerText || "暂无"}\n\n### 解析\n${problem.analysisText || "暂无"}`} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="space-y-2 rounded-lg border border-border/60 p-3">
              <h4 className="text-sm font-semibold">我的思路</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{problem.myThoughts || "暂无"}</p>
            </div>
            <div className="space-y-2 rounded-lg border border-border/60 p-3">
              <h4 className="text-sm font-semibold">错因分析</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{problem.errorSummary || problem.errorReason || "暂无"}</p>
            </div>
            <div className="space-y-2 rounded-lg border border-border/60 p-3">
              <h4 className="text-sm font-semibold">正确解法总结</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{problem.correctSummary || "暂无"}</p>
            </div>
          </div>

          {problem.imagePaths.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">题目图片</h3>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {problem.imagePaths.map((path) => (
                  <img key={path} src={path} alt={path} className="h-36 w-full rounded-md border border-border object-cover" />
                ))}
              </div>
            </div>
          )}

          <Separator />
          <div className="flex flex-wrap items-center gap-2">
            <Select value={problem.status} onValueChange={(value) => void updateStatus(value)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="secondary"
              onClick={() => {
                void incrementReview(problem.id, "待复习");
                setProblem({
                  ...problem,
                  reviewCount: problem.reviewCount + 1,
                });
                toast.success("复习记录已更新");
              }}
            >
              记录一次复习
            </Button>
          </div>
        </CardContent>
      </Card>

      <AIProblemPanel
        problem={problem}
        onExplanationReady={async (content) => {
          const draft = {
            subject: problem.subject,
            title: problem.title,
            questionText: problem.questionText,
            answerText: problem.answerText,
            analysisText: problem.analysisText,
            notes: problem.notes,
            myThoughts: problem.myThoughts,
            errorSummary: problem.errorSummary,
            correctSummary: problem.correctSummary,
            status: problem.status,
            errorReason: problem.errorReason,
            tags: problem.tags,
            imagePaths: problem.imagePaths,
            ocrRawText: problem.ocrRawText,
            aiExplanation: content,
          };
          const updated = await updateProblem(problem.id, draft);
          setProblem({
            ...updated,
          });
        }}
      />
    </div>
  );
}

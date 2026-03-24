import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProblemForm } from "@/components/problems/problem-form";
import type { Problem, ProblemDraft } from "@/types";
import { useProblemStore } from "@/store/problem-store";
import { useSettingsStore } from "@/store/settings-store";
import { problemService } from "@/services/problem-service";

export function ProblemEditorPage() {
  const params = useParams();
  const navigate = useNavigate();
  const { createProblem, updateProblem } = useProblemStore();
  const subjects = useSettingsStore((state) => state.settings.subjectOptions);
  const statuses = useSettingsStore((state) => state.settings.statusOptions);
  const [initialProblem, setInitialProblem] = useState<Problem>();
  const [submitting, setSubmitting] = useState(false);

  const editingId = params.id;

  useEffect(() => {
    if (!editingId) return;
    let active = true;
    const load = async () => {
      const problem = await problemService.getProblem(editingId);
      if (active && problem) setInitialProblem(problem);
    };
    void load();
    return () => {
      active = false;
    };
  }, [editingId]);

  const submit = async (draft: ProblemDraft) => {
    setSubmitting(true);
    try {
      if (editingId) {
        await updateProblem(editingId, draft);
        toast.success("错题已更新");
        navigate(`/problems/${editingId}`);
      } else {
        const created = await createProblem(draft);
        toast.success("错题已创建");
        navigate(`/problems/${created.id}`);
      }
    } catch (error) {
      toast.error((error as Error).message || "保存失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editingId ? "编辑错题" : "新增错题"}</CardTitle>
      </CardHeader>
      <CardContent>
        <ProblemForm initial={initialProblem} subjects={subjects} statuses={statuses} onSubmit={submit} submitting={submitting} />
      </CardContent>
    </Card>
  );
}


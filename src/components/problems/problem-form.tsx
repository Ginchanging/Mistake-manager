import { useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { open } from "@tauri-apps/plugin-dialog";
import { problemSchema, type ProblemFormValues } from "@/lib/schemas";
import { DEFAULT_ERROR_REASONS, DEFAULT_STATUS_OPTIONS } from "@/lib/constants";
import type { Problem, ProblemDraft } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { imageToTextWithFallback } from "@/services/ai/ocr-service";
import { isTauriApp } from "@/services/storage";

interface ProblemFormProps {
  initial?: Problem;
  subjects: string[];
  statuses?: string[];
  onSubmit: (draft: ProblemDraft) => Promise<void>;
  submitting: boolean;
}

export function ProblemForm({ initial, subjects, statuses, onSubmit, submitting }: ProblemFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tagInput, setTagInput] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const defaultValues: ProblemFormValues = useMemo(
    () => ({
      subject: initial?.subject ?? subjects[0] ?? "数学",
      title: initial?.title ?? "",
      questionText: initial?.questionText ?? "",
      answerText: initial?.answerText ?? "",
      analysisText: initial?.analysisText ?? "",
      notes: initial?.notes ?? "",
      myThoughts: initial?.myThoughts ?? "",
      errorSummary: initial?.errorSummary ?? "",
      correctSummary: initial?.correctSummary ?? "",
      status: initial?.status ?? "待复习",
      errorReason: initial?.errorReason ?? "",
      tags: initial?.tags ?? [],
      imagePaths: initial?.imagePaths ?? [],
      ocrRawText: initial?.ocrRawText ?? "",
      aiExplanation: initial?.aiExplanation ?? "",
    }),
    [initial, subjects],
  );
  const form = useForm<ProblemFormValues>({
    resolver: zodResolver(problemSchema) as never,
    defaultValues,
  });

  const tags = form.watch("tags");
  const imagePaths = form.watch("imagePaths");

  const addTag = (value: string) => {
    const next = value.trim();
    if (!next) return;
    if (tags.includes(next)) return;
    form.setValue("tags", [...tags, next], { shouldDirty: true });
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    form.setValue(
      "tags",
      tags.filter((item) => item !== tag),
      { shouldDirty: true },
    );
  };

  const appendImagePaths = (paths: string[]) => {
    const merged = [...imagePaths, ...paths].filter(Boolean);
    form.setValue("imagePaths", [...new Set(merged)], { shouldDirty: true });
  };

  const onPickImages = async () => {
    if (isTauriApp) {
      const selected = await open({
        multiple: true,
        filters: [
          {
            name: "Images",
            extensions: ["png", "jpg", "jpeg", "webp", "bmp"],
          },
        ],
      });
      if (!selected) return;
      const selectedPaths = Array.isArray(selected) ? selected : [selected];
      appendImagePaths(selectedPaths);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleWebFilePicked = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const paths = Array.from(files).map((file) => URL.createObjectURL(file));
    appendImagePaths(paths);
  };

  const runOCR = async () => {
    if (!imagePaths.length) {
      toast.error("请先上传图片");
      return;
    }
    setOcrLoading(true);
    try {
      const result = await imageToTextWithFallback(imagePaths[0]);
      form.setValue("ocrRawText", result.text, { shouldDirty: true });
      if (!form.getValues("questionText")) {
        form.setValue("questionText", result.text, { shouldDirty: true });
      }
      toast.success(`OCR 识别完成（${result.source === "cloud" ? "云端" : "本地"}）`);
    } catch (error) {
      toast.error((error as Error).message || "OCR 识别失败");
    } finally {
      setOcrLoading(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit(async (values) => {
        const parsed = problemSchema.parse(values);
        await onSubmit(parsed as ProblemDraft);
      })}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        multiple
        accept="image/*"
        onChange={(event) => handleWebFilePicked(event.target.files)}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>标题</Label>
          <Input placeholder="例如：二次函数最值题" {...form.register("title")} />
          <p className="text-xs text-rose-400">{form.formState.errors.title?.message}</p>
        </div>
        <div className="space-y-2">
          <Label>科目</Label>
          <Select value={form.watch("subject")} onValueChange={(value) => form.setValue("subject", value)}>
            <SelectTrigger>
              <SelectValue placeholder="请选择科目" />
            </SelectTrigger>
            <SelectContent>
              {subjects.map((subject) => (
                <SelectItem key={subject} value={subject}>
                  {subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label>掌握状态</Label>
          <Select
            value={form.watch("status")}
            onValueChange={(value) => form.setValue("status", value as ProblemFormValues["status"])}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(statuses as string[] | undefined)?.length
                ? statuses?.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))
                : DEFAULT_STATUS_OPTIONS.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>错因标签</Label>
          <Select value={form.watch("errorReason") || "none"} onValueChange={(value) => form.setValue("errorReason", value === "none" ? "" : value)}>
            <SelectTrigger>
              <SelectValue placeholder="选择错因" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">未设置</SelectItem>
              {DEFAULT_ERROR_REASONS.map((reason) => (
                <SelectItem key={reason} value={reason}>
                  {reason}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>标签</Label>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              placeholder="输入标签按回车"
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag(tagInput);
                }
              }}
            />
            <Button type="button" variant="secondary" onClick={() => addTag(tagInput)}>
              添加
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge key={tag} className="cursor-pointer" onClick={() => removeTag(tag)}>
                {tag} ×
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label>题干（支持 Markdown + LaTeX）</Label>
          <Textarea rows={8} placeholder="在这里输入题干..." {...form.register("questionText")} />
          <p className="text-xs text-rose-400">{form.formState.errors.questionText?.message}</p>
        </div>
        <div className="space-y-2">
          <Label>答案</Label>
          <Textarea rows={4} placeholder="输入标准答案..." {...form.register("answerText")} />
          <Label>解析</Label>
          <Textarea rows={4} placeholder="输入你的解析..." {...form.register("analysisText")} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-2">
          <Label>我的思路</Label>
          <Textarea rows={4} placeholder="记录你当时怎么想的..." {...form.register("myThoughts")} />
        </div>
        <div className="space-y-2">
          <Label>错因分析</Label>
          <Textarea rows={4} placeholder="总结为什么错..." {...form.register("errorSummary")} />
        </div>
        <div className="space-y-2">
          <Label>正确解法总结</Label>
          <Textarea rows={4} placeholder="写下正确方法和判断套路..." {...form.register("correctSummary")} />
        </div>
      </div>

      <div className="space-y-2">
        <Label>备注</Label>
        <Textarea rows={3} placeholder="补充备注..." {...form.register("notes")} />
      </div>

      <div className="space-y-3 rounded-lg border border-dashed border-cyan-500/40 p-4">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onPickImages}>
            <ImagePlus className="mr-1 h-4 w-4" />
            上传题目图片
          </Button>
          <Button type="button" variant="secondary" onClick={runOCR} disabled={ocrLoading}>
            {ocrLoading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
            OCR 识别填充
          </Button>
        </div>
        {!!imagePaths.length && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {imagePaths.map((path) => (
              <div key={path} className="relative overflow-hidden rounded-md border border-border bg-muted/40">
                <img src={path} alt={path} className="h-28 w-full object-cover" />
              </div>
            ))}
          </div>
        )}
        <div>
          <Label>OCR 原始文本</Label>
          <Textarea rows={4} {...form.register("ocrRawText")} />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={submitting || form.formState.isSubmitting}>
          {submitting || form.formState.isSubmitting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
          保存错题
        </Button>
      </div>
    </form>
  );
}

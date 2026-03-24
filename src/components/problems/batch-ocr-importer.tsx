import { useRef, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { BatchOCRDraft, ProblemDraft } from "@/types";
import { imageToTextWithFallback } from "@/services/ai/ocr-service";
import { createId } from "@/lib/utils";
import { isTauriApp } from "@/services/storage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface BatchOCRImporterProps {
  defaultSubject: string;
  onImport: (drafts: ProblemDraft[]) => Promise<void>;
}

function toDraft(text: string, imagePath: string, subject: string): ProblemDraft {
  const title = text.split("\n").find((line) => line.trim().length > 0)?.slice(0, 32) || "OCR 草稿题目";
  return {
    subject,
    title,
    questionText: text,
    answerText: "",
    analysisText: "",
    notes: "由批量 OCR 生成，请人工审核后完善。",
    myThoughts: "",
    errorSummary: "",
    correctSummary: "",
    status: "没看",
    errorReason: "",
    tags: [],
    imagePaths: [imagePath],
    ocrRawText: text,
    aiExplanation: "",
  };
}

export function BatchOCRImporter({ defaultSubject, onImport }: BatchOCRImporterProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [drafts, setDrafts] = useState<BatchOCRDraft[]>([]);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);

  const pickImages = async () => {
    if (isTauriApp) {
      const selected = await open({
        multiple: true,
        filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "bmp"] }],
      });
      if (!selected) return [];
      return Array.isArray(selected) ? selected : [selected];
    }
    return new Promise<string[]>((resolve) => {
      if (!fileInputRef.current) {
        resolve([]);
        return;
      }
      const handler = () => {
        const files = fileInputRef.current?.files;
        if (!files || files.length === 0) {
          resolve([]);
          return;
        }
        resolve(Array.from(files).map((file) => URL.createObjectURL(file)));
      };
      fileInputRef.current.onchange = handler;
      fileInputRef.current.click();
    });
  };

  const runBatchOCR = async () => {
    const paths = await pickImages();
    if (!paths.length) return;
    setProcessing(true);
    const pendingDrafts: BatchOCRDraft[] = paths.map((imagePath) => ({
      localId: createId("ocr_draft"),
      imagePath,
      recognizedText: "",
      draft: toDraft("", imagePath, defaultSubject),
      status: "pending",
    }));
    setDrafts(pendingDrafts);
    for (const item of pendingDrafts) {
      setDrafts((prev) =>
        prev.map((entry) => (entry.localId === item.localId ? { ...entry, status: "processing" } : entry)),
      );
      try {
        const result = await imageToTextWithFallback(item.imagePath);
        const nextDraft = toDraft(result.text, item.imagePath, defaultSubject);
        setDrafts((prev) =>
          prev.map((entry) =>
            entry.localId === item.localId
              ? {
                  ...entry,
                  recognizedText: result.text,
                  draft: nextDraft,
                  status: "done",
                }
              : entry,
          ),
        );
      } catch (error) {
        setDrafts((prev) =>
          prev.map((entry) =>
            entry.localId === item.localId
              ? {
                  ...entry,
                  status: "failed",
                  error: (error as Error).message,
                }
              : entry,
          ),
        );
      }
    }
    setProcessing(false);
  };

  const updateDraft = (id: string, patch: Partial<ProblemDraft>) => {
    setDrafts((prev) =>
      prev.map((item) => (item.localId === id ? { ...item, draft: { ...item.draft, ...patch } } : item)),
    );
  };

  const commitImport = async () => {
    const validDrafts = drafts.filter((item) => item.status === "done").map((item) => item.draft);
    if (!validDrafts.length) {
      toast.error("没有可导入的草稿");
      return;
    }
    setSaving(true);
    try {
      await onImport(validDrafts);
      toast.success(`已导入 ${validDrafts.length} 条错题草稿`);
      setDrafts([]);
    } catch (error) {
      toast.error((error as Error).message || "批量导入失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-cyan-500/20">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">批量导入（多图 OCR 审核入库）</CardTitle>
        <div className="flex gap-2">
          <input ref={fileInputRef} type="file" className="hidden" multiple accept="image/*" />
          <Button variant="outline" onClick={() => void runBatchOCR()} disabled={processing}>
            {processing ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
            上传并识别
          </Button>
          <Button onClick={() => void commitImport()} disabled={saving || processing}>
            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
            审核后入库
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {!drafts.length && <p className="text-sm text-muted-foreground">支持一次上传多张题图，逐个 OCR 后再审核入库。</p>}
        {drafts.map((item) => (
          <div key={item.localId} className="space-y-2 rounded-md border border-border/70 p-3">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>状态：{item.status}</span>
              {item.error && <span className="text-rose-400">{item.error}</span>}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <img src={item.imagePath} alt={item.imagePath} className="h-40 w-full rounded-md border border-border object-cover" />
              <div className="space-y-2 md:col-span-2">
                <Input value={item.draft.title} onChange={(event) => updateDraft(item.localId, { title: event.target.value })} />
                <Textarea
                  rows={5}
                  value={item.draft.questionText}
                  onChange={(event) => updateDraft(item.localId, { questionText: event.target.value })}
                />
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

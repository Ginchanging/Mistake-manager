import { useEffect, useMemo, useState } from "react";
import { Bot, Loader2, SendHorizonal, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { ChatMessage, Problem } from "@/types";
import { aiService } from "@/services/ai/ai-service";
import { problemService } from "@/services/problem-service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MathMarkdown } from "@/components/problems/math-markdown";
import { useSettingsStore } from "@/store/settings-store";

interface AIProblemPanelProps {
  problem: Problem;
  onExplanationReady?: (content: string) => Promise<void>;
}

export function AIProblemPanel({ problem, onExplanationReady }: AIProblemPanelProps) {
  const currentProvider = useSettingsStore((state) => state.settings.currentModelProvider);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [explaining, setExplaining] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [explanation, setExplanation] = useState(problem.aiExplanation || "");
  const [variations, setVariations] = useState("");

  useEffect(() => {
    let active = true;
    const loadChat = async () => {
      const payload = await problemService.getProblemChat(problem.id);
      if (active) setChatMessages(payload?.messages ?? []);
    };
    void loadChat();
    return () => {
      active = false;
    };
  }, [problem.id]);

  const canSend = useMemo(() => chatInput.trim().length > 0 && !chatting, [chatInput, chatting]);

  const handleExplain = async () => {
    setExplaining(true);
    try {
      const result = await aiService.explainProblem(problem, currentProvider);
      setExplanation(result.content);
      if (onExplanationReady) {
        await onExplanationReady(result.content);
      }
      toast.success("AI 讲解已生成");
    } catch (error) {
      toast.error((error as Error).message || "AI 讲解失败");
    } finally {
      setExplaining(false);
    }
  };

  const handleVariation = async () => {
    setGenerating(true);
    try {
      const result = await aiService.generateVariations(problem, currentProvider);
      setVariations(result.content);
      toast.success("变式训练已生成");
    } catch (error) {
      toast.error((error as Error).message || "变式训练失败");
    } finally {
      setGenerating(false);
    }
  };

  const sendChat = async () => {
    if (!canSend) return;
    const question = chatInput.trim();
    setChatInput("");
    setChatting(true);
    try {
      await aiService.chatWithProblem(problem.id, question, currentProvider);
      const payload = await problemService.getProblemChat(problem.id);
      setChatMessages(payload?.messages ?? []);
    } catch (error) {
      toast.error((error as Error).message || "对话失败");
    } finally {
      setChatting(false);
    }
  };

  return (
    <Card className="border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-transparent">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="inline-flex items-center gap-2 text-base">
          <Bot className="h-4 w-4 text-cyan-300" />
          AI 学习助手
        </CardTitle>
        <span className="text-xs text-muted-foreground">当前模型：{currentProvider}</span>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleExplain} disabled={explaining}>
            {explaining ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
            题目讲解 + 错因分析
          </Button>
          <Button variant="outline" onClick={handleVariation} disabled={generating}>
            {generating ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
            举一反三 + 难度提升
          </Button>
        </div>

        <Tabs defaultValue="explain">
          <TabsList>
            <TabsTrigger value="explain">AI 讲解</TabsTrigger>
            <TabsTrigger value="variations">变式训练</TabsTrigger>
            <TabsTrigger value="chat">继续追问</TabsTrigger>
          </TabsList>
          <TabsContent value="explain">
            <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
              <MathMarkdown content={explanation || "点击上方按钮生成讲解。"} />
            </div>
          </TabsContent>
          <TabsContent value="variations">
            <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
              <MathMarkdown content={variations || "点击上方按钮生成举一反三训练题。"} />
            </div>
          </TabsContent>
          <TabsContent value="chat" className="space-y-3">
            <ScrollArea className="h-72 rounded-md border border-border/70 p-3">
              <div className="space-y-3">
                {chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`rounded-md px-3 py-2 text-sm ${
                      message.role === "assistant"
                        ? "border border-cyan-500/30 bg-cyan-500/10"
                        : "border border-border bg-muted/30"
                    }`}
                  >
                    <p className="mb-1 text-xs text-muted-foreground">{message.role === "assistant" ? "AI" : "我"}</p>
                    <MathMarkdown content={message.content} />
                  </div>
                ))}
              </div>
            </ScrollArea>
            <div className="flex gap-2">
              <Input
                placeholder="继续追问：为什么这样做？有没有更简单方法？"
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void sendChat();
                  }
                }}
              />
              <Button onClick={() => void sendChat()} disabled={!canSend}>
                {chatting ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizonal className="h-4 w-4" />}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}


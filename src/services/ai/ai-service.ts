import type { ChatMessage, LLMMessage, LLMResult, Problem, ProviderName } from "@/types";
import { createProvider } from "./provider-registry";
import { settingsService } from "@/services/settings-service";
import { problemService } from "@/services/problem-service";

function buildConversationContext(problem: Problem, history: ChatMessage[], userPrompt: string): LLMMessage[] {
  const systemContext = [
    "你是错题讲解助手，回答需清晰、分步骤、鼓励学习者。",
    "你应结合当前错题上下文回答，必要时使用 Markdown + LaTeX。",
  ].join("\n");
  const problemContext = [
    `科目: ${problem.subject}`,
    `标题: ${problem.title}`,
    `题干: ${problem.questionText}`,
    `答案: ${problem.answerText || "（暂无）"}`,
    `解析: ${problem.analysisText || "（暂无）"}`,
    `我的思路: ${problem.myThoughts || "（暂无）"}`,
    `错因: ${problem.errorSummary || problem.errorReason || "（暂无）"}`,
    `正确总结: ${problem.correctSummary || "（暂无）"}`,
  ].join("\n");

  const messages: LLMMessage[] = [
    {
      role: "system",
      content: systemContext,
    },
    {
      role: "user",
      content: `当前错题上下文：\n${problemContext}`,
    },
  ];

  history.forEach((item) => {
    messages.push({
      role: item.role,
      content: item.content,
    });
  });
  messages.push({
    role: "user",
    content: userPrompt,
  });
  return messages;
}

export const aiService = {
  async explainProblem(problem: Problem, providerName?: ProviderName) {
    const settings = await settingsService.getSettings();
    const provider = await createProvider(providerName ?? settings.currentModelProvider, settings);
    return provider.explainProblem(problem);
  },

  async generateVariations(problem: Problem, providerName?: ProviderName) {
    const settings = await settingsService.getSettings();
    const provider = await createProvider(providerName ?? settings.currentModelProvider, settings);
    return provider.generateVariations(problem);
  },

  async chatWithProblem(problemId: string, userPrompt: string, providerName?: ProviderName): Promise<LLMResult> {
    const settings = await settingsService.getSettings();
    const provider = await createProvider(providerName ?? settings.currentModelProvider, settings);
    const problem = await problemService.getProblem(problemId);
    if (!problem) throw new Error("题目不存在");
    const history = (await problemService.getProblemChat(problemId))?.messages ?? [];
    const messages = buildConversationContext(problem, history, userPrompt);
    const result = await provider.chat(messages, { temperature: 0.35 });
    await problemService.appendChatMessage(problemId, "user", userPrompt);
    await problemService.appendChatMessage(problemId, "assistant", result.content);
    return result;
  },
};


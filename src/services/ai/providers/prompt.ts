import type { Problem } from "@/types";

export function buildProblemContext(problem: Problem) {
  return [
    `科目：${problem.subject}`,
    `标题：${problem.title}`,
    `题干：${problem.questionText}`,
    `答案：${problem.answerText || "（暂无）"}`,
    `已有解析：${problem.analysisText || "（暂无）"}`,
    `我的思路：${problem.myThoughts || "（暂无）"}`,
    `错因分析：${problem.errorSummary || problem.errorReason || "（暂无）"}`,
    `正确总结：${problem.correctSummary || "（暂无）"}`,
  ].join("\n");
}

export function explainPrompt(problem: Problem) {
  return [
    "你是严谨的中学学科导师，请用中文输出 Markdown，包含 LaTeX 数学公式。",
    "请按以下结构输出：",
    "1) 题目理解",
    "2) 常见误区与错因分析",
    "3) 分步骤解法",
    "4) 更简单的方法（如存在）",
    "5) 知识点总结",
    "",
    buildProblemContext(problem),
  ].join("\n");
}

export function variationPrompt(problem: Problem) {
  return [
    "请基于当前题目生成举一反三训练题，使用中文 Markdown + LaTeX。",
    "输出结构：",
    "1) 同类型变式题 1~3 道（题目+答案）",
    "2) 难度提升题 1 道（题目+答案）",
    "3) 每题简要解题思路",
    "",
    buildProblemContext(problem),
  ].join("\n");
}


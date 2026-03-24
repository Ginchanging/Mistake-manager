import type { LLMMessage, LLMRequestOptions, LLMResult, OCRResult, Problem } from "@/types";
import { AbstractLLMProvider, type ProviderRuntimeConfig } from "./base-provider";
import { explainPrompt, variationPrompt } from "./prompt";

interface ClaudeResponse {
  content?: Array<{
    type: string;
    text?: string;
  }>;
}

function extractClaudeText(payload: ClaudeResponse) {
  return (
    payload.content
      ?.filter((item) => item.type === "text")
      .map((item) => item.text ?? "")
      .join("\n")
      .trim() || "模型未返回有效内容。"
  );
}

function parseDataUrl(dataUrl: string) {
  const matched = dataUrl.match(/^data:(.*?);base64,(.*)$/);
  if (!matched) {
    return {
      media_type: "image/png",
      data: dataUrl,
    };
  }
  return {
    media_type: matched[1],
    data: matched[2],
  };
}

export class ClaudeProvider extends AbstractLLMProvider {
  readonly name = "claude" as const;

  constructor(config: ProviderRuntimeConfig) {
    super(config);
  }

  private endpoint() {
    const base = this.config.baseUrl.replace(/\/$/, "");
    return `${base}/messages`;
  }

  private headers() {
    return {
      "Content-Type": "application/json",
      "x-api-key": this.apiKey(),
      "anthropic-version": "2023-06-01",
    };
  }

  async chat(messages: LLMMessage[], options?: LLMRequestOptions): Promise<LLMResult> {
    if (!this.apiKey()) {
      if (this.shouldUseMockFallback()) {
        return this.fallbackResult("Claude API Key 未配置，返回开发态 Mock。");
      }
      throw this.toProviderError(
        { code: "MISSING_API_KEY", message: "请先配置 Claude API Key", recoverable: false },
        "MISSING_API_KEY",
      );
    }
    return this.withRetry(async () => {
      const payload = {
        model: this.model(),
        temperature: options?.temperature ?? 0.2,
        max_tokens: options?.maxTokens ?? 2048,
        messages: messages
          .filter((message) => message.role !== "system")
          .map((message) => ({ role: message.role, content: message.content })),
        system: messages.find((message) => message.role === "system")?.content || "",
      };
      const data = await this.fetchWithTimeout<ClaudeResponse>(
        this.endpoint(),
        {
          method: "POST",
          headers: this.headers(),
          body: JSON.stringify(payload),
        },
        options?.timeoutMs ?? this.config.timeoutMs,
      );
      return {
        content: extractClaudeText(data),
        provider: this.name,
        model: this.model(),
      };
    });
  }

  async imageToText(imageBase64OrDataUrl: string): Promise<OCRResult> {
    if (!this.apiKey()) {
      throw this.toProviderError(
        { code: "MISSING_API_KEY", message: "请先配置 Claude API Key", recoverable: false },
        "MISSING_API_KEY",
      );
    }
    const source = parseDataUrl(imageBase64OrDataUrl);
    const payload = {
      model: this.model(),
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "请识别图片中的题干、选项和公式，输出 Markdown + LaTeX。" },
            {
              type: "image",
              source: {
                type: "base64",
                media_type: source.media_type,
                data: source.data,
              },
            },
          ],
        },
      ],
    };
    const data = await this.fetchWithTimeout<ClaudeResponse>(this.endpoint(), {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(payload),
    });
    return { text: extractClaudeText(data), source: "cloud" };
  }

  explainProblem(problem: Problem) {
    return this.chat(
      [
        { role: "system", content: "你是严谨的中学老师。" },
        { role: "user", content: explainPrompt(problem) },
      ],
      { temperature: 0.3 },
    );
  }

  generateVariations(problem: Problem) {
    return this.chat(
      [
        { role: "system", content: "你是题目变式生成助手。" },
        { role: "user", content: variationPrompt(problem) },
      ],
      { temperature: 0.6 },
    );
  }
}


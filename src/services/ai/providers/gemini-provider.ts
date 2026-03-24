import type { LLMMessage, LLMRequestOptions, LLMResult, OCRResult, Problem } from "@/types";
import { AbstractLLMProvider, type ProviderRuntimeConfig } from "./base-provider";
import { explainPrompt, variationPrompt } from "./prompt";

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

function extractGeminiText(payload: GeminiResponse) {
  return (
    payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() || "模型未返回有效内容。"
  );
}

function dataUrlToInlineData(dataUrl: string) {
  const matched = dataUrl.match(/^data:(.*?);base64,(.*)$/);
  if (!matched) {
    return {
      mimeType: "image/png",
      data: dataUrl,
    };
  }
  return {
    mimeType: matched[1],
    data: matched[2],
  };
}

export class GeminiProvider extends AbstractLLMProvider {
  readonly name = "gemini" as const;

  constructor(config: ProviderRuntimeConfig) {
    super(config);
  }

  private endpoint() {
    const base = this.config.baseUrl.replace(/\/$/, "");
    return `${base}/models/${this.model()}:generateContent?key=${encodeURIComponent(this.apiKey())}`;
  }

  async chat(messages: LLMMessage[], options?: LLMRequestOptions): Promise<LLMResult> {
    if (!this.apiKey()) {
      if (this.shouldUseMockFallback()) {
        return this.fallbackResult("Gemini API Key 未配置，返回开发态 Mock。");
      }
      throw this.toProviderError(
        { code: "MISSING_API_KEY", message: "请先配置 Gemini API Key", recoverable: false },
        "MISSING_API_KEY",
      );
    }
    return this.withRetry(async () => {
      const prompt = messages
        .map((message) => `${message.role.toUpperCase()}:\n${message.content}`)
        .join("\n\n");
      const payload = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: options?.temperature ?? 0.2,
          topP: options?.topP ?? 0.95,
          maxOutputTokens: options?.maxTokens ?? 2048,
        },
      };
      const data = await this.fetchWithTimeout<GeminiResponse>(
        this.endpoint(),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
        options?.timeoutMs ?? this.config.timeoutMs,
      );
      return {
        content: extractGeminiText(data),
        provider: this.name,
        model: this.model(),
      };
    });
  }

  async imageToText(imageBase64OrDataUrl: string): Promise<OCRResult> {
    if (!this.apiKey()) {
      throw this.toProviderError(
        { code: "MISSING_API_KEY", message: "请先配置 Gemini API Key", recoverable: false },
        "MISSING_API_KEY",
      );
    }
    const inlineData = dataUrlToInlineData(imageBase64OrDataUrl);
    const payload = {
      contents: [
        {
          role: "user",
          parts: [
            { text: "请识别图片里的题目内容，输出 Markdown 与 LaTeX 公式。" },
            {
              inlineData,
            },
          ],
        },
      ],
    };
    const data = await this.fetchWithTimeout<GeminiResponse>(this.endpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return {
      text: extractGeminiText(data),
      source: "cloud",
    };
  }

  explainProblem(problem: Problem) {
    return this.chat(
      [
        { role: "system", content: "你是严谨的中学老师。" },
        { role: "user", content: explainPrompt(problem) },
      ],
      { temperature: 0.25 },
    );
  }

  generateVariations(problem: Problem) {
    return this.chat(
      [
        { role: "system", content: "你是题目变式训练助手。" },
        { role: "user", content: variationPrompt(problem) },
      ],
      { temperature: 0.5 },
    );
  }
}


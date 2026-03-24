import type { LLMMessage, LLMRequestOptions, LLMResult, OCRResult, Problem, ProviderName } from "@/types";
import { AbstractLLMProvider, type ProviderRuntimeConfig } from "./base-provider";
import { explainPrompt, variationPrompt } from "./prompt";

interface OpenAIChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export class OpenAICompatibleProvider extends AbstractLLMProvider {
  readonly name: ProviderName;

  constructor(name: ProviderName, config: ProviderRuntimeConfig) {
    super(config);
    this.name = name;
  }

  private endpoint(path: string) {
    return `${this.config.baseUrl.replace(/\/$/, "")}${path}`;
  }

  private headers() {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.apiKey()}`,
      ...(this.name === "doubao" && this.config.appId ? { "X-App-Id": this.config.appId } : {}),
    };
  }

  private parseContent(result: OpenAIChatResponse) {
    return result.choices?.[0]?.message?.content?.trim() || "模型未返回有效内容。";
  }

  async chat(messages: LLMMessage[], options?: LLMRequestOptions): Promise<LLMResult> {
    if (!this.apiKey()) {
      if (this.shouldUseMockFallback()) {
        return this.fallbackResult("当前未配置 API Key，已返回开发态 Mock 响应。");
      }
      throw this.toProviderError(
        { code: "MISSING_API_KEY", message: "请先在设置页配置 API Key", recoverable: false },
        "MISSING_API_KEY",
      );
    }
    return this.withRetry(async () => {
      const payload = {
        model: this.model(),
        messages: messages.map((item) => ({ role: item.role, content: item.content })),
        temperature: options?.temperature ?? 0.2,
        top_p: options?.topP ?? 0.95,
        max_tokens: options?.maxTokens ?? 2048,
      };
      const data = await this.fetchWithTimeout<OpenAIChatResponse>(
        this.endpoint("/chat/completions"),
        {
          method: "POST",
          headers: this.headers(),
          body: JSON.stringify(payload),
        },
        options?.timeoutMs ?? this.config.timeoutMs,
      );
      return {
        content: this.parseContent(data),
        provider: this.name,
        model: this.model(),
        usage: {
          promptTokens: data.usage?.prompt_tokens,
          completionTokens: data.usage?.completion_tokens,
          totalTokens: data.usage?.total_tokens,
        },
      };
    });
  }

  async imageToText(imageBase64OrDataUrl: string): Promise<OCRResult> {
    if (!this.apiKey()) {
      throw this.toProviderError(
        { code: "MISSING_API_KEY", message: "请先在设置页配置 API Key", recoverable: false },
        "MISSING_API_KEY",
      );
    }
    const prompt = "请识别图片中的题目文字与公式，输出 Markdown，并将公式转成 LaTeX。";
    return this.withRetry(async () => {
      const payload = {
        model: this.model(),
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imageBase64OrDataUrl } },
            ],
          },
        ],
      };
      const data = await this.fetchWithTimeout<OpenAIChatResponse>(this.endpoint("/chat/completions"), {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(payload),
      });
      return {
        text: this.parseContent(data),
        source: "cloud",
      };
    });
  }

  explainProblem(problem: Problem) {
    return this.chat(
      [
        {
          role: "system",
          content: "你是一名擅长中学错题讲解的老师。",
        },
        {
          role: "user",
          content: explainPrompt(problem),
        },
      ],
      {
        temperature: 0.3,
      },
    );
  }

  generateVariations(problem: Problem) {
    return this.chat(
      [
        {
          role: "system",
          content: "你是中学训练题生成器，输出需要严谨且可直接练习。",
        },
        {
          role: "user",
          content: variationPrompt(problem),
        },
      ],
      {
        temperature: 0.55,
      },
    );
  }
}


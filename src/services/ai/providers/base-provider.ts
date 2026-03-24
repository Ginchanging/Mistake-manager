import type {
  LLMMessage,
  LLMRequestOptions,
  LLMResult,
  OCRResult,
  Problem,
  ProviderConfig,
  ProviderError,
  ProviderName,
} from "@/types";

export interface ProviderRuntimeConfig extends ProviderConfig {
  apiKey: string;
  enableDevMockFallback: boolean;
}

export interface BaseLLMProvider {
  readonly name: ProviderName;
  chat(messages: LLMMessage[], options?: LLMRequestOptions): Promise<LLMResult>;
  imageToText(imageBase64OrDataUrl: string): Promise<OCRResult>;
  explainProblem(problem: Problem): Promise<LLMResult>;
  generateVariations(problem: Problem): Promise<LLMResult>;
}

export abstract class AbstractLLMProvider implements BaseLLMProvider {
  abstract readonly name: ProviderName;
  protected readonly config: ProviderRuntimeConfig;

  constructor(config: ProviderRuntimeConfig) {
    this.config = config;
  }

  protected toProviderError(error: unknown, fallback = "UNKNOWN_ERROR"): ProviderError {
    if (typeof error === "object" && error && "code" in error && "message" in error) {
      const e = error as { code: string; message: string; recoverable?: boolean };
      return {
        provider: this.name,
        code: e.code ?? fallback,
        message: e.message ?? "Unknown provider error",
        recoverable: !!e.recoverable,
      };
    }
    if (error instanceof Error) {
      return {
        provider: this.name,
        code: fallback,
        message: error.message,
        recoverable: true,
      };
    }
    return {
      provider: this.name,
      code: fallback,
      message: "Unexpected provider error",
      recoverable: true,
    };
  }

  protected async withRetry<T>(task: () => Promise<T>, retries = this.config.maxRetries): Promise<T> {
    let attempt = 0;
    let lastError: unknown;
    while (attempt <= retries) {
      try {
        return await task();
      } catch (error) {
        lastError = error;
        if (attempt >= retries) break;
        const wait = 600 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
      attempt += 1;
    }
    throw this.toProviderError(lastError, "RETRY_EXHAUSTED");
  }

  protected async fetchWithTimeout<T>(
    url: string,
    init: RequestInit,
    timeoutMs = this.config.timeoutMs,
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      const rawText = await response.text();
      if (!response.ok) {
        throw {
          code: `HTTP_${response.status}`,
          message: rawText || response.statusText,
          recoverable: response.status >= 500 || response.status === 429,
        };
      }
      return JSON.parse(rawText) as T;
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        throw {
          code: "TIMEOUT",
          message: `Provider request timeout after ${timeoutMs}ms`,
          recoverable: true,
        };
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  protected model() {
    return this.config.model;
  }

  protected apiKey() {
    return this.config.apiKey;
  }

  protected shouldUseMockFallback() {
    return this.config.enableDevMockFallback && import.meta.env.DEV;
  }

  protected fallbackResult(content: string): LLMResult {
    return {
      content,
      provider: this.name,
      model: this.model(),
    };
  }

  protected fallbackOCR(text: string): OCRResult {
    return { text, source: "cloud" };
  }

  abstract chat(messages: LLMMessage[], options?: LLMRequestOptions): Promise<LLMResult>;
  abstract imageToText(imageBase64OrDataUrl: string): Promise<OCRResult>;
  abstract explainProblem(problem: Problem): Promise<LLMResult>;
  abstract generateVariations(problem: Problem): Promise<LLMResult>;
}

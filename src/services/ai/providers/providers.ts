import { ClaudeProvider } from "./claude-provider";
import { GeminiProvider } from "./gemini-provider";
import { OpenAICompatibleProvider } from "./openai-compatible-provider";
import type { ProviderRuntimeConfig } from "./base-provider";

export class OpenAIProvider extends OpenAICompatibleProvider {
  constructor(config: ProviderRuntimeConfig) {
    super("openai", config);
  }
}

export class QwenProvider extends OpenAICompatibleProvider {
  constructor(config: ProviderRuntimeConfig) {
    super("qwen", config);
  }
}

export class DoubaoProvider extends OpenAICompatibleProvider {
  constructor(config: ProviderRuntimeConfig) {
    super("doubao", config);
  }
}

export class GrokProvider extends OpenAICompatibleProvider {
  constructor(config: ProviderRuntimeConfig) {
    super("grok", config);
  }
}

export { GeminiProvider, ClaudeProvider };


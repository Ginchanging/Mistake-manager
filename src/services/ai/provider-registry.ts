import type { AppSettings, ProviderName } from "@/types";
import { keyVault } from "@/services/security/key-vault";
import type { BaseLLMProvider } from "./providers/base-provider";
import type { ProviderRuntimeConfig } from "./providers/base-provider";
import {
  ClaudeProvider,
  DoubaoProvider,
  GeminiProvider,
  GrokProvider,
  OpenAIProvider,
  QwenProvider,
} from "./providers/providers";

async function loadRuntimeConfig(settings: AppSettings, providerName: ProviderName): Promise<ProviderRuntimeConfig> {
  const providerConfig = settings.providerConfigs[providerName];
  const apiKey = await keyVault.getApiKey(providerName);
  return {
    ...providerConfig,
    apiKey,
    enableDevMockFallback: settings.enableDevMockFallback,
  };
}

export async function createProvider(
  providerName: ProviderName,
  settings: AppSettings,
): Promise<BaseLLMProvider> {
  const config = await loadRuntimeConfig(settings, providerName);
  switch (providerName) {
    case "openai":
      return new OpenAIProvider(config);
    case "qwen":
      return new QwenProvider(config);
    case "doubao":
      return new DoubaoProvider(config);
    case "gemini":
      return new GeminiProvider(config);
    case "grok":
      return new GrokProvider(config);
    case "claude":
      return new ClaudeProvider(config);
    default:
      return new OpenAIProvider(config);
  }
}


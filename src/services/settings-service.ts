import { DEFAULT_APP_SETTINGS } from "@/lib/constants";
import type { AppSettings, ProviderName } from "@/types";
import { dataGateway } from "./storage";
import { keyVault } from "./security/key-vault";

const ENV_KEY_MAP: Record<ProviderName, string | undefined> = {
  openai: import.meta.env.VITE_OPENAI_API_KEY,
  qwen: import.meta.env.VITE_QWEN_API_KEY,
  doubao: import.meta.env.VITE_DOUBAO_API_KEY,
  gemini: import.meta.env.VITE_GEMINI_API_KEY,
  grok: import.meta.env.VITE_GROK_API_KEY,
  claude: import.meta.env.VITE_CLAUDE_API_KEY,
};

async function hydrateProviderKeys(settings: AppSettings) {
  const providers = Object.keys(settings.providerConfigs) as ProviderName[];
  await Promise.all(
    providers.map(async (provider) => {
      const existing = await keyVault.getApiKey(provider);
      if (existing) return;
      const envKey = ENV_KEY_MAP[provider];
      if (envKey) {
        await keyVault.setApiKey(provider, envKey);
      }
    }),
  );
}

export const settingsService = {
  async getSettings() {
    try {
      const settings = await dataGateway.getSettings();
      await hydrateProviderKeys(settings);
      return settings;
    } catch {
      return DEFAULT_APP_SETTINGS;
    }
  },

  async saveSettings(next: AppSettings) {
    return dataGateway.saveSettings(next);
  },

  async setProviderApiKey(provider: ProviderName, apiKey: string) {
    await keyVault.setApiKey(provider, apiKey);
  },

  async getProviderApiKey(provider: ProviderName) {
    return keyVault.getApiKey(provider);
  },

  async removeProviderApiKey(provider: ProviderName) {
    await keyVault.removeApiKey(provider);
  },
};


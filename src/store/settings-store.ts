import { create } from "zustand";
import { DEFAULT_APP_SETTINGS } from "@/lib/constants";
import type { AppSettings, ProviderName, ThemeMode } from "@/types";
import { settingsService } from "@/services/settings-service";

interface SettingsState {
  settings: AppSettings;
  providerKeys: Record<ProviderName, string>;
  loading: boolean;
  loadSettings: () => Promise<void>;
  saveSettings: (next: AppSettings) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setCurrentProvider: (provider: ProviderName) => Promise<void>;
  setProviderConfig: (provider: ProviderName, patch: Partial<AppSettings["providerConfigs"][ProviderName]>) => Promise<void>;
  setProviderApiKey: (provider: ProviderName, apiKey: string) => Promise<void>;
  removeProviderApiKey: (provider: ProviderName) => Promise<void>;
}

function applyTheme(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  if (theme === "system") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.classList.add(prefersDark ? "dark" : "light");
    return;
  }
  root.classList.add(theme);
}

const defaultKeys: Record<ProviderName, string> = {
  openai: "",
  qwen: "",
  doubao: "",
  gemini: "",
  grok: "",
  claude: "",
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_APP_SETTINGS,
  providerKeys: defaultKeys,
  loading: false,
  async loadSettings() {
    set({ loading: true });
    const settings = await settingsService.getSettings();
    const providers = Object.keys(settings.providerConfigs) as ProviderName[];
    const providerKeyEntries = await Promise.all(
      providers.map(async (provider) => [provider, await settingsService.getProviderApiKey(provider)] as const),
    );
    const providerKeys = providerKeyEntries.reduce(
      (acc, [provider, key]) => ({ ...acc, [provider]: key }),
      defaultKeys,
    );
    applyTheme(settings.theme);
    set({ settings, providerKeys, loading: false });
  },
  async saveSettings(next) {
    const saved = await settingsService.saveSettings(next);
    applyTheme(saved.theme);
    set({ settings: saved });
  },
  async setTheme(theme) {
    const next = {
      ...get().settings,
      theme,
    };
    await get().saveSettings(next);
  },
  async setCurrentProvider(provider) {
    const next = {
      ...get().settings,
      currentModelProvider: provider,
    };
    await get().saveSettings(next);
  },
  async setProviderConfig(provider, patch) {
    const next = {
      ...get().settings,
      providerConfigs: {
        ...get().settings.providerConfigs,
        [provider]: {
          ...get().settings.providerConfigs[provider],
          ...patch,
        },
      },
    };
    await get().saveSettings(next);
  },
  async setProviderApiKey(provider, apiKey) {
    await settingsService.setProviderApiKey(provider, apiKey);
    set((state) => ({
      providerKeys: {
        ...state.providerKeys,
        [provider]: apiKey,
      },
    }));
  },
  async removeProviderApiKey(provider) {
    await settingsService.removeProviderApiKey(provider);
    set((state) => ({
      providerKeys: {
        ...state.providerKeys,
        [provider]: "",
      },
    }));
  },
}));


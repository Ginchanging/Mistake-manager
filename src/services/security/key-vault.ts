import { Stronghold } from "@tauri-apps/plugin-stronghold";
import { appDataDir, join } from "@tauri-apps/api/path";
import type { ProviderName } from "@/types";
import { isTauriApp } from "@/services/storage";

const VAULT_FALLBACK_KEY = "mistake-manager::vault-fallback";
const VAULT_PASSWORD_KEY = "mistake-manager::vault-password";

function getOrCreateVaultPassword() {
  if (typeof window === "undefined" || !window.localStorage) {
    return "mistake-manager-default-password";
  }
  const existing = window.localStorage.getItem(VAULT_PASSWORD_KEY);
  if (existing) return existing;
  const next = `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  window.localStorage.setItem(VAULT_PASSWORD_KEY, next);
  return next;
}

interface FallbackVault {
  [key: string]: string;
}

function fallbackRead() {
  if (typeof window === "undefined" || !window.localStorage) return {};
  const raw = window.localStorage.getItem(VAULT_FALLBACK_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as FallbackVault;
  } catch {
    return {};
  }
}

function fallbackWrite(payload: FallbackVault) {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.setItem(VAULT_FALLBACK_KEY, JSON.stringify(payload));
}

async function withStronghold() {
  const path = await join(await appDataDir(), "mistake-manager-vault.hold");
  const password = getOrCreateVaultPassword();
  const stronghold = await Stronghold.load(path, password);
  let client;
  try {
    client = await stronghold.loadClient("mistake-manager");
  } catch {
    client = await stronghold.createClient("mistake-manager");
  }
  return { stronghold, store: client.getStore() };
}

export const keyVault = {
  async setApiKey(provider: ProviderName, key: string) {
    const slot = `provider:${provider}:api_key`;
    if (!key.trim()) {
      await this.removeApiKey(provider);
      return;
    }
    if (isTauriApp) {
      try {
        const { stronghold, store } = await withStronghold();
        await store.insert(slot, Array.from(new TextEncoder().encode(key)));
        await stronghold.save();
        return;
      } catch {
        // continue with local fallback
      }
    }
    const payload = fallbackRead();
    payload[slot] = btoa(unescape(encodeURIComponent(key)));
    fallbackWrite(payload);
  },

  async getApiKey(provider: ProviderName) {
    const slot = `provider:${provider}:api_key`;
    if (isTauriApp) {
      try {
        const { store } = await withStronghold();
        const value = await store.get(slot);
        if (!value) return "";
        return new TextDecoder().decode(new Uint8Array(value));
      } catch {
        // continue with local fallback
      }
    }
    const payload = fallbackRead();
    if (!payload[slot]) return "";
    try {
      return decodeURIComponent(escape(atob(payload[slot])));
    } catch {
      return "";
    }
  },

  async removeApiKey(provider: ProviderName) {
    const slot = `provider:${provider}:api_key`;
    if (isTauriApp) {
      try {
        const { stronghold, store } = await withStronghold();
        await store.remove(slot);
        await stronghold.save();
      } catch {
        // continue with local fallback
      }
    }
    const payload = fallbackRead();
    delete payload[slot];
    fallbackWrite(payload);
  },
};


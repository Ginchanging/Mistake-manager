import type { DataGateway } from "./data-gateway";
import { LocalStorageDataGateway } from "./local-storage-gateway";
import { TauriDataGateway } from "./tauri-gateway";

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

const isTauriRuntime = typeof window !== "undefined" && !!window.__TAURI_INTERNALS__;

export const dataGateway: DataGateway = isTauriRuntime
  ? new TauriDataGateway()
  : new LocalStorageDataGateway();

export const isTauriApp = isTauriRuntime;


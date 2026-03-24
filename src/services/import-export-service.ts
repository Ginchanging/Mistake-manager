import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile, readTextFile } from "@tauri-apps/plugin-fs";
import { dataGateway, isTauriApp } from "./storage";
import type { ImportExportPayload } from "@/types";

export const importExportService = {
  async exportAsJson() {
    const payload = await dataGateway.exportJsonData();
    if (!isTauriApp) {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `mistake-manager-export-${Date.now()}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      return;
    }
    const path = await save({
      defaultPath: `mistake-manager-export-${Date.now()}.json`,
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (path) {
      await writeTextFile(path, JSON.stringify(payload, null, 2));
    }
  },

  async importFromJson(pathOrContent: string) {
    if (!pathOrContent.trim()) return;
    let payload: ImportExportPayload;
    if (pathOrContent.trim().startsWith("{")) {
      payload = JSON.parse(pathOrContent) as ImportExportPayload;
    } else if (isTauriApp) {
      const text = await readTextFile(pathOrContent);
      payload = JSON.parse(text) as ImportExportPayload;
    } else {
      payload = JSON.parse(pathOrContent) as ImportExportPayload;
    }
    await dataGateway.importJsonData(payload);
  },

  async backupDatabase(path: string) {
    return dataGateway.backupDatabase(path);
  },

  async restoreDatabase(path: string) {
    return dataGateway.restoreDatabase(path);
  },
};


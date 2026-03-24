import { createWorker } from "tesseract.js";
import type { OCRResult, ProviderName } from "@/types";
import { createProvider } from "./provider-registry";
import { dataGateway } from "@/services/storage";
import { settingsService } from "@/services/settings-service";

function ensureDataUrl(base64OrDataUrl: string) {
  if (base64OrDataUrl.startsWith("data:")) return base64OrDataUrl;
  return `data:image/png;base64,${base64OrDataUrl}`;
}

export async function imageToTextWithFallback(
  source: string,
  providerName?: ProviderName,
): Promise<OCRResult> {
  const settings = await settingsService.getSettings();
  const provider = await createProvider(providerName ?? settings.currentModelProvider, settings);

  let imageDataUrl = source;
  if (!source.startsWith("data:")) {
    imageDataUrl = await dataGateway.readFileAsBase64(source);
  }
  imageDataUrl = ensureDataUrl(imageDataUrl);

  try {
    return await provider.imageToText(imageDataUrl);
  } catch {
    const worker = await createWorker("eng+chi_sim");
    try {
      const result = await worker.recognize(imageDataUrl);
      const text = result.data.text?.trim() || "";
      return {
        text,
        source: "local",
      };
    } finally {
      await worker.terminate();
    }
  }
}


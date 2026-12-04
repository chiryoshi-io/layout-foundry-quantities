// Web Worker for <layout-foundry-gang-sheet>. Decoding, measuring, packing and export all run here.
// It reuses the site's worker logic (lib/gangsheet/worker-core.ts) and adds fixed-sheet packing.
// Designs stay in this worker's memory. Nothing is uploaded or sent anywhere.

import { packFixedSheets } from "../../engine/fixed-sheets";
import { parseCutMargin, withStickerRules } from "../../../lib/gangsheet/cut-rules";
import { exportPngPanels } from "../../../lib/gangsheet/export-png";
import { createGangsheetHandler, type Platform } from "../../../lib/gangsheet/worker-core";
import { preloadPdf } from "./lazy-export-pdf";
import type { EmbedSheetRequest, EmbedSheetResponse } from "./worker-protocol";

interface WorkerScope {
  name: string;
  onmessage: ((event: MessageEvent<EmbedSheetRequest>) => void) | null;
  postMessage(message: EmbedSheetResponse): void;
}
const scope = self as unknown as WorkerScope;

// Same browser pieces as the site's workers/gangsheet.worker.ts.
const browser: Platform<ImageBitmap> = {
  async decode(bytes) {
    const blob = new Blob([bytes as Uint8Array<ArrayBuffer>]);
    // Keep colour values and alpha exactly as stored in the file.
    const bitmap = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("This browser cannot read the image.");
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    canvas.width = 0;
    canvas.height = 0;
    return { bitmap, width: bitmap.width, height: bitmap.height, rgba: data };
  },
  crop(bitmap, box, size) {
    const resize = size ? { resizeWidth: size.width, resizeHeight: size.height, resizeQuality: "medium" as const } : {};
    return createImageBitmap(bitmap, box.x, box.y, box.width, box.height, { premultiplyAlpha: "none", ...resize });
  },
  // Print exports decode just the visible box, straight from the file, with no pixel read-back.
  decodeBox(bytes, box) {
    const blob = new Blob([bytes as Uint8Array<ArrayBuffer>]);
    return createImageBitmap(blob, box.x, box.y, box.width, box.height, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  },
  close(bitmap) {
    bitmap.close();
  },
  // Clean-up only: the import asks for no thumbnails, so these pictures are made just for before and after.
  async thumbnail(preview, maxSidePx) {
    const scale = Math.min(1, maxSidePx / preview.width, maxSidePx / preview.height);
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(preview.width * scale)), Math.max(1, Math.round(preview.height * scale)));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot read the image.");
    ctx.drawImage(preview, 0, 0, canvas.width, canvas.height);
    return canvas.convertToBlob({ type: "image/png" });
  },
  cropPixels(rgba, width, height, box, size) {
    const data = rgba instanceof Uint8ClampedArray ? rgba : new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.length);
    const resize = size ? { resizeWidth: size.width, resizeHeight: size.height, resizeQuality: "medium" as const } : {};
    return createImageBitmap(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, width, height), box.x, box.y, box.width, box.height, { premultiplyAlpha: "none", ...resize });
  },
  exportPng: exportPngPanels,
};

const handler = createGangsheetHandler(browser);

async function handle(request: EmbedSheetRequest): Promise<EmbedSheetResponse> {
  if (request.type !== "pack-sheets") return handler.handle(request);
  try {
    const margin = request.cutMarginMm === undefined ? null : parseCutMargin(request.cutMarginMm);
    if (request.cutMarginMm !== undefined && margin === null) throw new Error("The cut line margin must be from 0 to 5 mm.");
    const input = withStickerRules(request.input, margin);
    return { type: "packed-sheets", requestId: request.requestId, plan: packFixedSheets(input, request.options) };
  } catch (error) {
    return { type: "error", requestId: request.requestId, message: (error as Error).message };
  }
}

// One message at a time, in order, so an export never runs while an import is still changing the store.
let queue: Promise<void> = Promise.resolve();
scope.onmessage = (event) => {
  if (event.data.type !== "pack-sheets") handler.receive(event.data);
  queue = queue.then(async () => scope.postMessage(await handle(event.data)));
};

// The element names the worker "…pdf" when the shop wants PDF print files: load pdf-lib now, during page load.
queue = queue.then(async () => {
  if (scope.name.endsWith("pdf")) await preloadPdf().catch(() => undefined);
  scope.postMessage({ type: "ready", requestId: 0 });
});

// Browser-only PNG export. Draws the sheet on OffscreenCanvas at 300 DPI (by default), writes a pHYs chunk
// so print software reads the correct physical size, and splits tall sheets into numbered panels.
// Runs inside the worker; nothing leaves the device.
//
// Memory: each panel is drawn and compressed in horizontal bands of at most BAND_PIXELS, so a 2.4 m sheet
// at 300 DPI needs about 32 MB of canvas instead of one 750 MB canvas, and designs are decoded only for
// the bands they appear in (BitmapSource). That keeps a 200-design sheet
// inside a mid-range phone's memory (docs/performance/mobile-200-designs.md). Every design is drawn with
// the same position, size and smoothing as before, so the pixels are the same; only the PNG compression
// differs. Browsers without CompressionStream fall back to one canvas per panel.

import type { StripPackResult } from "./contract";
import { mmToPixels } from "./measure";
import { planPanels, type Panel } from "./panels";
import { encodePngFromBands, writePngDpi } from "./png";

export const EXPORT_DPI = 300;
/** Largest band drawn at once: 8 megapixels, 32 MB of RGBA. */
export const BAND_PIXELS = 8_388_608;

export interface PngPanelBlob {
  panel: Panel;
  blob: Blob;
}

/**
 * Where the export gets each design's bitmap (trimmed to its visible box), by the placement's itemId.
 * The worker decodes designs only when a band needs them and closes each one after its last band
 * (`done`), so a sheet never holds every full-size design at once. A plain Map also works.
 */
export interface BitmapSource<B = ImageBitmap> {
  get(id: string): Promise<B>;
  done(id: string): void;
}

function sourceOf(assets: Map<string, ImageBitmap> | BitmapSource): BitmapSource {
  if (!(assets instanceof Map)) return assets;
  return {
    get: async (id) => {
      const bitmap = assets.get(id);
      if (!bitmap) throw new Error(`No image was supplied for design "${id}".`);
      return bitmap;
    },
    done: () => undefined,
  };
}

/** Designs with a placement touching sheet rows `top` to `top + rows`. */
function idsInRows(result: StripPackResult, pxPerMm: number, top: number, rows: number): Set<string> {
  const ids = new Set<string>();
  for (const placement of result.placements) {
    if ((placement.yMm + placement.heightMm) * pxPerMm > top && placement.yMm * pxPerMm < top + rows) ids.add(placement.itemId);
  }
  return ids;
}

/** Fetches the bitmaps for some rows, starts fetching the next rows', and frees designs not needed below. */
class BandBitmaps {
  private lastRow = new Map<string, number>();
  private loaded = new Map<string, Promise<ImageBitmap>>();

  constructor(private source: BitmapSource, private result: StripPackResult, private pxPerMm: number) {
    for (const placement of result.placements) {
      const bottom = (placement.yMm + placement.heightMm) * pxPerMm;
      this.lastRow.set(placement.itemId, Math.max(this.lastRow.get(placement.itemId) ?? 0, bottom));
    }
  }

  private request(id: string) {
    let bitmap = this.loaded.get(id);
    if (!bitmap) {
      bitmap = this.source.get(id);
      bitmap.catch(() => undefined); // a prefetch that fails is reported when the band needs it
      this.loaded.set(id, bitmap);
    }
    return bitmap;
  }

  async forRows(top: number, rows: number, nextRows: number): Promise<Map<string, ImageBitmap>> {
    const ids = idsInRows(this.result, this.pxPerMm, top, rows);
    // Decoding runs off this thread, so the next band's designs decode while this band is drawn.
    for (const id of idsInRows(this.result, this.pxPerMm, top + rows, nextRows)) void this.request(id);
    const bitmaps = new Map<string, ImageBitmap>();
    for (const id of ids) bitmaps.set(id, await this.request(id));
    return bitmaps;
  }

  release(throughRow: number) {
    for (const id of [...this.loaded.keys()]) {
      if ((this.lastRow.get(id) ?? 0) <= throughRow) this.done(id);
    }
  }

  done(id: string) {
    if (!this.loaded.has(id)) return;
    this.loaded.delete(id);
    this.source.done(id);
  }

  async closeAll() {
    for (const [id, bitmap] of [...this.loaded]) {
      await bitmap.catch(() => undefined);
      this.done(id);
    }
  }
}

type Context = OffscreenCanvasRenderingContext2D;

/**
 * Draws every placement that touches rows `top` to `top + rows` of the sheet (in pixels) onto `ctx`,
 * shifted up so row `top` is the canvas's row 0. `top` is a whole number, so each design keeps the
 * same fractional position and is resampled exactly as it would be on one tall canvas.
 */
function drawRows(ctx: Context, result: StripPackResult, assets: Map<string, ImageBitmap>, pxPerMm: number, top: number, rows: number) {
  for (const placement of result.placements) {
    // Skip placements that do not touch these rows.
    const placementTop = placement.yMm * pxPerMm;
    const placementBottom = (placement.yMm + placement.heightMm) * pxPerMm;
    if (placementBottom <= top || placementTop >= top + rows) continue;
    const bitmap = assets.get(placement.itemId);
    if (!bitmap) throw new Error(`No image was supplied for design "${placement.itemId}".`);

    const x = placement.xMm * pxPerMm;
    const y = placementTop - top;
    const w = placement.widthMm * pxPerMm;
    const h = placement.heightMm * pxPerMm;
    ctx.save();
    if (placement.rotated) {
      // 90° clockwise, matching geometry.ts: the design's top-left goes to the placement's top-right.
      ctx.translate(x + w, y);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(bitmap, 0, 0, h, w);
    } else {
      ctx.drawImage(bitmap, x, y, w, h);
    }
    ctx.restore();
  }
}

function context(canvas: OffscreenCanvas, readBack: boolean): Context {
  // readBack keeps the canvas in main memory, where getImageData is cheap, for the banded path.
  const ctx = canvas.getContext("2d", readBack ? { willReadFrequently: true } : undefined);
  if (!ctx) throw new Error("This browser cannot draw the sheet. Try PDF export instead.");
  return ctx;
}

function smooth(ctx: Context) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
}

/** One panel, drawn and compressed band by band. */
async function bandedPanel(result: StripPackResult, bitmaps: BandBitmaps, pxPerMm: number, panel: Panel, dpi: number): Promise<Blob> {
  const bandRows = Math.max(1, Math.min(panel.heightPx, Math.floor(BAND_PIXELS / panel.widthPx)));
  const canvas = new OffscreenCanvas(panel.widthPx, bandRows);
  const ctx = context(canvas, true);
  async function* bands() {
    for (let offset = 0; offset < panel.heightPx; offset += bandRows) {
      const rows = Math.min(bandRows, panel.heightPx - offset);
      const top = panel.yPx + offset;
      const assets = await bitmaps.forRows(top, rows, bandRows);
      if (assets.size === 0) {
        // Nothing is printed in these rows: they are fully transparent, so skip drawing and reading back.
        // The encoder writes them from one shared buffer of zeros.
        yield rows;
        continue;
      }
      ctx.clearRect(0, 0, panel.widthPx, bandRows);
      smooth(ctx);
      drawRows(ctx, result, assets, pxPerMm, top, rows);
      const pixels = ctx.getImageData(0, 0, panel.widthPx, rows).data;
      bitmaps.release(top + rows);
      yield pixels;
    }
  }
  try {
    return await encodePngFromBands(panel.widthPx, panel.heightPx, dpi, bands());
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** One panel on one canvas, encoded by the browser. Used when CompressionStream is missing. */
async function wholePanel(result: StripPackResult, bitmaps: BandBitmaps, pxPerMm: number, panel: Panel, dpi: number): Promise<Blob> {
  const canvas = new OffscreenCanvas(panel.widthPx, panel.heightPx);
  try {
    const ctx = context(canvas, false);
    smooth(ctx);
    drawRows(ctx, result, await bitmaps.forRows(panel.yPx, panel.heightPx, 0), pxPerMm, panel.yPx, panel.heightPx);
    bitmaps.release(panel.yPx + panel.heightPx);
    const encoded = await canvas.convertToBlob({ type: "image/png" });
    return new Blob([writePngDpi(new Uint8Array(await encoded.arrayBuffer()), dpi)], { type: "image/png" });
  } finally {
    // Release the panel's pixel memory straight away; big sheets can hold hundreds of MB.
    canvas.width = 0;
    canvas.height = 0;
  }
}

// `assets` gives decoded bitmaps already trimmed to their visible box (the worker trims at import),
// keyed by the placement's itemId: a Map, or a BitmapSource that decodes on demand.
export async function exportPngPanels(
  result: StripPackResult,
  assets: Map<string, ImageBitmap> | BitmapSource,
  dpi = EXPORT_DPI,
): Promise<PngPanelBlob[]> {
  const pxPerMm = dpi / 25.4;
  const sheetWidthPx = mmToPixels(result.filmWidthMm, dpi);
  const sheetHeightPx = mmToPixels(result.lengthMm, dpi);
  const panels = planPanels(sheetWidthPx, sheetHeightPx);
  const banded = typeof CompressionStream === "function";
  const bitmaps = new BandBitmaps(sourceOf(assets), result, pxPerMm);
  const out: PngPanelBlob[] = [];
  try {
    for (const panel of panels) {
      const blob = banded ? await bandedPanel(result, bitmaps, pxPerMm, panel, dpi) : await wholePanel(result, bitmaps, pxPerMm, panel, dpi);
      out.push({ panel, blob });
    }
  } finally {
    await bitmaps.closeAll();
  }
  return out;
}

// Contract signature from BUILD-STATUS.md: one Blob per panel, top to bottom.
export async function exportPng(
  result: StripPackResult,
  assets: Map<string, ImageBitmap>,
  dpi = EXPORT_DPI,
): Promise<Blob[]> {
  return (await exportPngPanels(result, assets, dpi)).map((entry) => entry.blob);
}

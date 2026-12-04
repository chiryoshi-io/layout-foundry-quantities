// The worker's logic, kept free of browser globals so it can be unit-tested in Node.
// workers/gangsheet.worker.ts supplies the browser pieces (createImageBitmap, OffscreenCanvas) as a `Platform`.

import { analysePixels, applyCleanUp, initialCleanUp, parseCleanUpChoice, type CleanUpChoice, type CleanUpState, type PixelReport } from "./clean-up";
import type { StripPackResult } from "./contract";
import { CutOutlineCache, cutLinesSvg, sheetCutPaths } from "./cut-lines";
import { parseCutMargin, withStickerRules, type CutPath } from "./cut-rules";
import { exportPdf } from "./export-pdf";
import type { BitmapSource } from "./export-png";
import type { Panel } from "./panels";
import { DEFAULT_ASSUMED_DPI, imageLimitProblem, physicalSize, qualityWarnings, type PhysicalSize } from "./measure";
import { detectFormat, encodePngFromRgba, readJpegDpi, readJpegSize, readPngInfo } from "./png";
import type { ExportedFile, FilmSettings, GangsheetRequest, GangsheetResponse, ImportFile, ImportFailure } from "./protocol";
import { compareStripPackers, SHAPE_DEFAULT_CELL_MM, type ShapeItemInput } from "../../packages/engine/shape-strip";
import { opacityMapFromRgba, shapeMaskFromOpacity, type OpacityMap } from "./shape-mask";
import { findVisibleBox, type PixelBox } from "./trim";
import type { DesignAsset } from "./types";

export interface Decoded<B> {
  bitmap: B;
  width: number;
  height: number;
  rgba: Uint8Array | Uint8ClampedArray;
}

export interface Platform<B> {
  decode(bytes: Uint8Array): Promise<Decoded<B>>;
  /** Cuts `box` out of the bitmap, scaled to `size` when given. */
  crop(bitmap: B, box: PixelBox, size?: { width: number; height: number }): Promise<B>;
  /** Optional: decodes only `box` of the file, with no pixel read-back. Used by print exports. */
  decodeBox?(bytes: Uint8Array, box: PixelBox): Promise<B>;
  close(bitmap: B): void;
  /** Optional: a small PNG of the preview, at most `maxSidePx` on its longest side, for the page's design list. */
  thumbnail?(preview: B, maxSidePx: number): Promise<Blob>;
  /**
   * Optional: cuts `box` out of RGBA pixels already in memory, scaled to `size` when given, with no
   * full-size bitmap in between. Clean-up uses it for the preview; without it, the file is decoded again.
   */
  cropPixels?(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number, box: PixelBox, size?: { width: number; height: number }): Promise<B>;
  exportPng(result: StripPackResult, bitmaps: BitmapSource<B>, dpi: number): Promise<{ panel: Panel; blob: Blob }[]>;
}

/**
 * Longest side, in pixels per inch of the design's printed size, of the small copy kept for previews.
 * The storefront preview is drawn at about 22 DPI on a 56 cm film, so 72 DPI leaves room for sharp screens.
 */
export const PREVIEW_DPI = 72;

/**
 * Longest side, in pixels, of the thumbnail the page shows in its design list: 56 CSS pixels on a
 * screen with 3 device pixels to each. Showing the full-size file there instead made the browser
 * hold a full-size decoded copy of every design in view (queue item 18).
 */
export const THUMBNAIL_PX = 168;

interface Stored<B> {
  original: Uint8Array;    // the file as added. It never changes, so turning clean-up off restores it.
  originalFormat: "png" | "jpeg";
  originalBox: PixelBox;   // the original's visible box
  // The file every export uses: the PDF export embeds it, the PNG export decodes it again. It is the
  // original, or a cleaned PNG copy of it while a clean-up step is on.
  bytes: Uint8Array;
  format: "png" | "jpeg";  // of `bytes`
  // Small trimmed copy for previews. Full-size bitmaps are not kept: 200 designs at 300 DPI need about
  // 1 GB decoded, more than a mid-range phone gives one tab (docs/performance/mobile-200-designs.md).
  preview: B;
  previewWidth: number;    // pixels across the preview
  asset: DesignAsset;
  hasTransparency: boolean;
  opacity: OpacityMap;     // small copy of where the ink is, for shape-aware packing
  report: PixelReport;     // the original's plain background and faint pixels, from import
  cleanUp: CleanUpState;
  // A width the visitor set, with the visible width in pixels it was set for. When clean-up changes the
  // visible box, the design keeps the same scale: only the part that went is lost from its width.
  widthBasis: { widthMm: number; boxWidth: number } | null;
}

/** Everything settle() needs to (re)build a stored design from decoded pixels. */
type Source<B> = Pick<Stored<B>, "original" | "originalFormat" | "bytes" | "format" | "report" | "cleanUp" | "widthBasis"> & {
  id: string;
  fileName: string;
  dpi: number | null;
  originalBox?: PixelBox;
};

function hasTransparentPixel(rgba: Uint8Array | Uint8ClampedArray): boolean {
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) return true;
  return false;
}

/** A margin from a request, checked again here: the worker never trusts the page's arithmetic. */
function cutMargin(value: number): number {
  const margin = parseCutMargin(value);
  if (margin === null) throw new Error("The cut line margin must be from 0 to 5 mm.");
  return margin;
}

export function createGangsheetHandler<B>(platform: Platform<B>) {
  const store = new Map<string, Stored<B>>();
  // The newest clean-up request received for each design (see receive()).
  const newestCleanUp = new Map<string, number>();
  // Sticker sheets: each design's cut outline, traced once per size and margin.
  const outlines = new CutOutlineCache(400);
  let film: FilmSettings | undefined;

  const cutPaths = (result: StripPackResult, marginMm: number): CutPath[] =>
    sheetCutPaths(result, (id) => store.get(id)?.opacity, cutMargin(marginMm), outlines);

  const usableWidth = () => (film ? film.filmWidthMm - 2 * film.edgeMarginMm : undefined);

  const describe = (s: Omit<Stored<B>, "asset">, base: Omit<DesignAsset, "widthMm" | "heightMm" | "effectiveDpi" | "warnings">, size: PhysicalSize): DesignAsset => ({
    ...base,
    widthMm: size.widthMm,
    heightMm: size.heightMm,
    effectiveDpi: size.effectiveDpi,
    warnings: qualityWarnings({
      format: s.format,
      hasTransparency: s.hasTransparency,
      size,
      fileBytes: s.original.length,
      pixelWidth: base.pixelWidth,
      pixelHeight: base.pixelHeight,
      usableFilmWidthMm: usableWidth(),
    }),
  });

  /**
   * Trims, sizes and stores a design from decoded pixels: the original at import, or a cleaned copy.
   * The previous entry for the same id, if any, is replaced only once everything has worked.
   */
  async function settle(
    source: Source<B>,
    pixels: Pick<Decoded<B>, "rgba" | "width" | "height">,
    cropPreview: (box: PixelBox, size?: { width: number; height: number }) => Promise<B>,
  ): Promise<Stored<B>> {
    const trimmed = findVisibleBox(pixels.rgba, pixels.width, pixels.height);
    if (!trimmed) throw new Error("This image is fully transparent, so there is nothing to print.");
    const basis = source.widthBasis;
    const userWidthMm = basis ? Math.max(1, Math.round((basis.widthMm * trimmed.width) / basis.boxWidth)) : null;
    const printed = physicalSize({ trimmed, fileDpi: source.dpi, userWidthMm });
    const scale = Math.min(1, (PREVIEW_DPI * printed.widthMm) / 25.4 / trimmed.width, (PREVIEW_DPI * printed.heightMm) / 25.4 / trimmed.height);
    const size = { width: Math.max(1, Math.round(trimmed.width * scale)), height: Math.max(1, Math.round(trimmed.height * scale)) };
    const preview = await cropPreview(trimmed, scale < 1 ? size : undefined);
    try {
      const stored: Omit<Stored<B>, "asset"> = {
        original: source.original,
        originalFormat: source.originalFormat,
        originalBox: source.originalBox ?? trimmed,
        bytes: source.bytes,
        format: source.format,
        preview,
        previewWidth: size.width,
        hasTransparency: source.format === "png" && hasTransparentPixel(pixels.rgba),
        opacity: opacityMapFromRgba(pixels.rgba, pixels.width, pixels.height, trimmed),
        report: source.report,
        cleanUp: source.cleanUp,
        widthBasis: basis,
      };
      const asset = describe(
        stored,
        { id: source.id, fileName: source.fileName, pixelWidth: pixels.width, pixelHeight: pixels.height, trimmed, dpi: source.dpi },
        printed,
      );
      const previous = store.get(source.id);
      if (previous) platform.close(previous.preview);
      const done = { ...stored, asset };
      store.set(source.id, done);
      return done;
    } catch (error) {
      platform.close(preview);
      throw error;
    }
  }

  async function importOne(file: ImportFile): Promise<DesignAsset> {
    // A Blob is read here, one file at a time, so only one file's bytes are held before decoding.
    const bytes = new Uint8Array(file.bytes instanceof Blob ? await file.bytes.arrayBuffer() : file.bytes);
    const format = detectFormat(bytes);
    if (format === "unknown") throw new Error("Only PNG and JPG files are supported.");
    const png = format === "png" ? readPngInfo(bytes) : null;
    const dpi = png ? png.dpi : readJpegDpi(bytes);
    // Check the size the header declares before decoding, so a small file cannot make the browser
    // allocate gigabytes. A JPG with no readable frame header is refused here too.
    const declared = png ?? readJpegSize(bytes);
    if (!declared) throw new Error("The JPG file is damaged or incomplete.");
    const tooLarge = imageLimitProblem(declared.width, declared.height, bytes.length);
    if (tooLarge) throw new Error(tooLarge);

    const decoded = await platform.decode(bytes);
    try {
      // What clean-up could offer: a plain background, and faint pixels. Nothing is changed here.
      const report = analysePixels(decoded.rgba, decoded.width, decoded.height);
      const stored = await settle(
        { id: file.id, fileName: file.fileName, original: bytes, originalFormat: format, bytes, format, dpi, report, cleanUp: initialCleanUp(report), widthBasis: null },
        decoded,
        (box, size) => platform.crop(decoded.bitmap, box, size),
      );
      return stored.asset;
    } finally {
      platform.close(decoded.bitmap); // the full-size bitmap is no longer needed once cropped
    }
  }

  /** A small PNG of part of a bitmap, at most THUMBNAIL_PX on its longest side. */
  async function thumbnailOf(bitmap: B, box: PixelBox): Promise<Blob | undefined> {
    if (!platform.thumbnail) return undefined;
    const scale = Math.min(1, THUMBNAIL_PX / box.width, THUMBNAIL_PX / box.height);
    const size = { width: Math.max(1, Math.round(box.width * scale)), height: Math.max(1, Math.round(box.height * scale)) };
    const small = await platform.crop(bitmap, box, scale < 1 ? size : undefined);
    try {
      return await platform.thumbnail(small, THUMBNAIL_PX);
    } finally {
      platform.close(small);
    }
  }

  /** Decodes the original file again for clean-up: only its pixels are kept, the bitmap is closed at once. */
  async function originalPixels(stored: Stored<B>, keep?: (bitmap: B) => Promise<void>) {
    const decoded = await platform.decode(stored.original);
    try {
      if (keep) await keep(decoded.bitmap);
    } finally {
      platform.close(decoded.bitmap);
    }
    return { rgba: decoded.rgba, width: decoded.width, height: decoded.height };
  }

  /**
   * Applies a clean-up choice to one design, always starting from a fresh decode of the original file.
   * A step that would leave nothing to print is left off, and `kept` says so. When any pixel changes,
   * the cleaned pixels are stored as a PNG, which the layout, the previews and every export then use.
   * Memory: the original's full-size bitmap is closed as soon as its pixels are read, and the preview is
   * cut straight from those pixels (cropPixels), so one full-size copy is held while this runs.
   */
  async function cleanUp(id: string, requested: CleanUpChoice, wantBefore: boolean): Promise<Extract<GangsheetResponse, { type: "cleaned" }>> {
    const stored = store.get(id);
    if (!stored) throw new Error(`Design "${id}" has not been imported.`);
    let before: Blob | undefined;
    // The original's small picture, when asked for, is made while its bitmap is still open.
    let pixels = await originalPixels(stored, wantBefore ? async (bitmap) => void (before = await thumbnailOf(bitmap, stored.originalBox)) : undefined);
    let choice = requested;
    const kept: string[] = [];
    let result = applyCleanUp(pixels.rgba, pixels.width, pixels.height, choice, stored.report);
    while (result.emptiedBy) {
      // The pixels were changed: start again from the original with that step left off.
      kept.push(
        result.emptiedBy === "background"
          ? "Removing the background would leave nothing to print, so we kept it."
          : "Making the faint pixels clear would leave nothing to print, so we kept them.",
      );
      choice = result.emptiedBy === "background" ? { ...choice, backgroundTolerance: null } : { ...choice, faintThreshold: null };
      pixels = await originalPixels(stored);
      result = applyCleanUp(pixels.rgba, pixels.width, pixels.height, choice, stored.report);
    }
    const state: CleanUpState = { ...result.state, kept: kept.length ? kept.join(" ") : null };
    const bytes = result.changed ? await encodePngFromRgba(pixels.rgba, pixels.width, pixels.height, stored.asset.dpi ?? DEFAULT_ASSUMED_DPI) : stored.original;
    let reopened: B | null = null;
    try {
      const { rgba, width, height } = pixels;
      const cropPreview = platform.cropPixels
        ? (box: PixelBox, size?: { width: number; height: number }) => platform.cropPixels!(rgba, width, height, box, size)
        : async (box: PixelBox, size?: { width: number; height: number }) => {
            reopened = (await platform.decode(bytes)).bitmap;
            return platform.crop(reopened, box, size);
          };
      const done = await settle(
        {
          id,
          fileName: stored.asset.fileName,
          original: stored.original,
          originalFormat: stored.originalFormat,
          originalBox: stored.originalBox,
          bytes,
          format: result.changed ? "png" : stored.originalFormat,
          dpi: stored.asset.dpi,
          report: stored.report,
          cleanUp: state,
          widthBasis: stored.widthBasis,
        },
        pixels,
        cropPreview,
      );
      const after = platform.thumbnail ? await platform.thumbnail(done.preview, THUMBNAIL_PX) : undefined;
      return {
        type: "cleaned",
        requestId: 0,
        asset: done.asset,
        opacity: done.opacity,
        cleanUp: done.cleanUp,
        ...(after ? { after } : {}),
        ...(before && result.changed ? { before } : {}),
      };
    } finally {
      if (reopened) platform.close(reopened);
    }
  }

  const baseName = (result: StripPackResult) => `gang-sheet-${result.filmWidthMm}x${result.lengthMm}mm`;

  /**
   * Bitmaps for a PNG export at `dpi`. A design whose preview is dense enough at its current size is
   * drawn from the preview. Otherwise the full-size design is decoded when a band first needs it and
   * closed after its last band, so only the designs in view are held at full size.
   */
  function bitmapsFor(dpi: number): BitmapSource<B> {
    const decoded = new Map<string, B>();
    return {
      async get(id) {
        const stored = store.get(id);
        if (!stored) throw new Error(`Design "${id}" has not been imported.`);
        const fullSize = stored.previewWidth === stored.asset.trimmed.width;
        if (fullSize || (stored.previewWidth * 25.4) / stored.asset.widthMm >= dpi) return stored.preview;
        const { bytes, asset } = stored;
        let bitmap: B;
        if (platform.decodeBox) bitmap = await platform.decodeBox(bytes, asset.trimmed);
        else {
          const full = await platform.decode(bytes);
          try {
            bitmap = await platform.crop(full.bitmap, asset.trimmed);
          } finally {
            platform.close(full.bitmap);
          }
        }
        decoded.set(id, bitmap);
        return bitmap;
      },
      done(id) {
        const bitmap = decoded.get(id);
        if (bitmap) platform.close(bitmap);
        decoded.delete(id);
      },
    };
  }

  async function handle(request: GangsheetRequest): Promise<GangsheetResponse> {
    const { requestId } = request;
    try {
      switch (request.type) {
        case "import": {
          if (request.film) film = request.film;
          const assets: DesignAsset[] = [];
          const failures: ImportFailure[] = [];
          const opacity: Record<string, OpacityMap> = {};
          const thumbnails: Record<string, Blob> = {};
          const cleanUpStates: Record<string, CleanUpState> = {};
          const makeThumbnails = platform.thumbnail && request.thumbnails !== false;
          // One at a time keeps peak memory to a single decoded image.
          for (const file of request.files) {
            try {
              const asset = await importOne(file);
              assets.push(asset);
              const stored = store.get(asset.id);
              if (stored) {
                opacity[asset.id] = stored.opacity;
                cleanUpStates[asset.id] = stored.cleanUp;
              }
              if (stored && makeThumbnails && platform.thumbnail) thumbnails[asset.id] = await platform.thumbnail(stored.preview, THUMBNAIL_PX);
            } catch (error) {
              failures.push({ id: file.id, fileName: file.fileName, message: (error as Error).message });
            }
          }
          return { type: "imported", requestId, assets, failures, opacity, cleanUp: cleanUpStates, ...(makeThumbnails ? { thumbnails } : {}) };
        }
        case "set-width": {
          const stored = store.get(request.id);
          if (!stored) throw new Error(`Design "${request.id}" has not been imported.`);
          const { asset } = stored;
          stored.asset = describe(stored, asset, physicalSize({ trimmed: asset.trimmed, fileDpi: asset.dpi, userWidthMm: request.widthMm }));
          // Kept with the visible width it was set for, so a later clean-up keeps the same scale.
          stored.widthBasis = { widthMm: stored.asset.widthMm, boxWidth: asset.trimmed.width };
          return { type: "resized", requestId, asset: stored.asset };
        }
        case "clean-up": {
          // A newer choice for this design is already waiting: its answer is the one the page uses.
          if ((newestCleanUp.get(request.id) ?? requestId) > requestId) return { type: "superseded", requestId };
          const choice = parseCleanUpChoice(request.choice);
          if (!choice) throw new Error("The clean-up settings are not valid.");
          return { ...(await cleanUp(request.id, choice, request.before === true)), requestId };
        }
        case "export": {
          const { result } = request;
          const missing = result.placements.map((p) => p.itemId).filter((id) => !store.has(id));
          if (missing.length) throw new Error(`Some designs are missing: ${[...new Set(missing)].join(", ")}.`);
          const files: ExportedFile[] = [];
          const paths = request.cutMarginMm === undefined ? null : cutPaths(result, request.cutMarginMm);
          if (request.format === "pdf") {
            const bytes = new Map([...store].map(([id, s]) => [id, s.bytes]));
            const designs = new Map([...store].map(([id, s]) => [id, s.asset]));
            files.push({ fileName: `${baseName(result)}.pdf`, blob: await exportPdf(result, bytes, { designs, ...(paths ? { cutPaths: paths } : {}) }) });
          } else {
            const dpi = request.dpi ?? 300;
            for (const { panel, blob } of await platform.exportPng(result, bitmapsFor(dpi), dpi)) {
              const suffix = panel.count > 1 ? `-panel-${panel.number}-of-${panel.count}` : "";
              files.push({ fileName: `${baseName(result)}${suffix}.png`, blob });
            }
            // The print PNG stays as it is; the cut paths travel beside it as a vector file at the sheet's size.
            if (paths) {
              const svg = cutLinesSvg(paths, result.filmWidthMm, result.lengthMm);
              files.push({ fileName: `${baseName(result)}-cut-lines.svg`, blob: new Blob([svg], { type: "image/svg+xml" }) });
            }
          }
          return { type: "exported", requestId, format: request.format, files };
        }
        case "cut-paths":
          return { type: "cut-paths", requestId, paths: cutPaths(request.result, request.cutMarginMm) };
        case "pack": {
          const cellMm = request.cellMm ?? SHAPE_DEFAULT_CELL_MM;
          const margin = request.cutMarginMm === undefined ? null : cutMargin(request.cutMarginMm);
          // Masks are built at the size the page asks for, so a design resized with set-width still matches.
          // On a sticker sheet each mask is the sticker's filled shape, so no design lands inside another's gap.
          const items: ShapeItemInput[] = request.input.items.map((item) => {
            const stored = store.get(item.id);
            if (!stored || !Number.isSafeInteger(item.widthMm) || !Number.isSafeInteger(item.heightMm)) return item;
            const map = margin === null ? stored.opacity : outlines.get(stored.opacity, item.widthMm, item.heightMm, margin).packingMap;
            return { ...item, mask: shapeMaskFromOpacity(map, item.widthMm, item.heightMm, cellMm) };
          });
          const comparison = compareStripPackers({ ...withStickerRules(request.input, margin), cellMm, items });
          return {
            type: "packed",
            requestId,
            result: comparison.result,
            chosen: comparison.chosen,
            rectanglesLengthMm: comparison.rectangles.lengthMm,
            shapesSkipped: comparison.shapesSkipped,
          };
        }
        case "release": {
          for (const id of request.ids ?? [...store.keys()]) {
            const stored = store.get(id);
            if (stored) platform.close(stored.preview);
            store.delete(id);
          }
          if (store.size === 0) outlines.clear();
          return { type: "released", requestId, remaining: store.size };
        }
      }
    } catch (error) {
      return { type: "error", requestId, message: (error as Error).message };
    }
  }

  /**
   * Notes a request as soon as it arrives, before the queue reaches it. A worker calls this from
   * onmessage, so an older clean-up request for the same design can be skipped instead of decoded.
   */
  function receive(request: GangsheetRequest) {
    if (request.type === "clean-up") newestCleanUp.set(request.id, Math.max(newestCleanUp.get(request.id) ?? 0, request.requestId));
  }

  return { handle, receive, size: () => store.size };
}

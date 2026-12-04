// Event payloads. Pure functions, so the documented shapes are unit-tested in Node.
// README.md documents every field; change both together.

import type { StripPackResult, StripPlacement } from "../../engine/strip";
import { quantityForLength, type GangSheetConfig } from "./config";

export const EVENT_SHEET_READY = "lf-sheet-ready";
export const EVENT_SHEET_RESET = "lf-sheet-reset";
export const EVENT_QUANTITY = "lf-quantity";
export const EVENT_ERROR = "lf-error";

export interface PrintFile {
  fileName: string;
  blob: Blob;
}

export interface SheetDesignSummary {
  id: string;
  fileName: string;
  widthMm: number;
  heightMm: number;
  copies: number;
  effectiveDpi: number;
  warnings: string[];
  // Clean-up the shopper turned on, in words ("White background removed"). Empty when none.
  changes: string[];
}

export interface PackedSheet {
  variantId: string | null;     // the host's variant id in "sheets" pricing, otherwise null
  lengthMm: number;             // packed length of this sheet (a variant's full length in "sheets" pricing)
  placements: StripPlacement[];
  wastePercent: number;
  printFiles: PrintFile[];      // PNG panels top to bottom, or one PDF
  // Sticker sheets with PNG print files: an SVG of the sheet's cut paths at its exact size in mm.
  // Null otherwise (a sticker sheet's PDF already holds its cut paths, in the CutContour spot colour).
  cutFile: PrintFile | null;
  thumbnail: Blob;              // small PNG preview of this sheet
}

export interface SheetReadyDetail {
  version: 1;
  units: "cm" | "in";
  filmWidthMm: number;
  lengthMm: number;             // total packed length over all sheets
  billedLengthMm: number;       // length mode: packed length raised to the minimum length
  pricing:
    | { mode: "length"; unitLabel: string; unitMicrometres: number; quantity: number }
    | { mode: "sheets"; variants: { variantId: string; quantity: number }[] };
  quantity: number;             // length mode: units of the host's product; sheets mode: number of sheets
  packer: "rectangles" | "shapes";
  format: "png" | "pdf";
  dpi: number;                  // PNG resolution; 300 by default
  placements: StripPlacement[]; // placements of the first sheet (all sheets are in `sheets`)
  printFile: Blob;              // first file of the first sheet
  thumbnail: Blob;              // thumbnail of the first sheet
  sheets: PackedSheet[];
  designs: SheetDesignSummary[];
  // Sticker sheet (`cut-lines` attribute): the cut margin and the number of stickers, one cut path
  // each. Null for an ordinary gang sheet.
  cutLines: { marginMm: number; stickers: number; spotColour: "CutContour" } | null;
}

export interface SheetReadyInput {
  config: GangSheetConfig;
  packer: "rectangles" | "shapes";
  dpi: number;
  sheets: { variantId: string | null; result: StripPackResult; printFiles: PrintFile[]; cutFile?: PrintFile | null; thumbnail: Blob }[];
  designs: SheetDesignSummary[];
}

export function buildSheetReadyDetail(input: SheetReadyInput): SheetReadyDetail {
  const { config } = input;
  if (input.sheets.length === 0 || input.sheets[0].printFiles.length === 0) throw new Error("There is no sheet to send.");
  const sheets: PackedSheet[] = input.sheets.map((s) => ({
    variantId: s.variantId,
    lengthMm: s.result.lengthMm,
    placements: s.result.placements,
    wastePercent: s.result.wastePercent,
    printFiles: s.printFiles,
    cutFile: s.cutFile ?? null,
    thumbnail: s.thumbnail,
  }));
  const lengthMm = sheets.reduce((sum, s) => sum + s.lengthMm, 0);

  let pricing: SheetReadyDetail["pricing"];
  let quantity: number;
  let billedLengthMm = lengthMm;
  if (config.pricing.mode === "length") {
    const q = quantityForLength(lengthMm, config.minLengthMm, config.pricing.stepMicrometres);
    billedLengthMm = q.billedLengthMm;
    quantity = q.quantity;
    pricing = { mode: "length", unitLabel: config.pricing.label, unitMicrometres: config.pricing.stepMicrometres, quantity };
  } else {
    // Count sheets per variant, in the order the host listed its variants.
    const counts = new Map<string, number>();
    for (const s of sheets) if (s.variantId) counts.set(s.variantId, (counts.get(s.variantId) ?? 0) + 1);
    const variants = config.pricing.variants.filter((v) => counts.has(v.id)).map((v) => ({ variantId: v.id, quantity: counts.get(v.id)! }));
    quantity = sheets.length;
    pricing = { mode: "sheets", variants };
  }

  return {
    version: 1,
    units: config.units,
    filmWidthMm: config.filmWidthMm,
    lengthMm,
    billedLengthMm,
    pricing,
    quantity,
    packer: input.packer,
    format: config.printFormat,
    dpi: input.dpi,
    placements: sheets[0].placements,
    printFile: sheets[0].printFiles[0].blob,
    thumbnail: sheets[0].thumbnail,
    sheets,
    designs: input.designs,
    cutLines:
      config.cutMarginMm === null
        ? null
        : { marginMm: config.cutMarginMm, stickers: sheets.reduce((sum, s) => sum + s.placements.length, 0), spotColour: "CutContour" },
  };
}

// The lf-quantity payload is in quantities-payload.ts, which imports nothing, so the Quantities result view
// can bring it without sharing a chunk with the element.
export { buildQuantityDetail, type QuantityDetail } from "./quantities-payload";

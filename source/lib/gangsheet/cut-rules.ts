// Sticker sheet rules: the cut line margin and the gaps it needs. Tiny and dependency-free, so the
// hub page and the storefront element can use them without loading the cut line tracing
// (cut-lines.ts), which runs only in the workers.
//
// Lengths the engines see stay whole millimetres. The margin is the one value kept in tenths of a
// millimetre, at the input boundary, because 1.5 mm is the usual print-and-cut margin.

/** Usual print-and-cut margin from the ink to the cut line. */
export const CUT_MARGIN_DEFAULT_MM = 1.5;
export const CUT_MARGIN_MIN_MM = 0;
export const CUT_MARGIN_MAX_MM = 5;
/** Gap kept between two neighbouring cut lines, on top of both margins. */
export const CUT_LINE_CLEARANCE_MM = 1;
/** The spot colour print-and-cut software reads as the cut path (Roland VersaWorks, Mimaki, Summa). */
export const CUT_CONTOUR_NAME = "CutContour";

/** A margin rounded to whole tenths of a millimetre, or null when it is not a number from 0 to 5 mm. */
export function parseCutMargin(value: unknown): number | null {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number) || number < CUT_MARGIN_MIN_MM) return null;
  const tenths = Math.round(number * 10);
  if (tenths > CUT_MARGIN_MAX_MM * 10) return null;
  return tenths / 10;
}

function marginTenths(marginMm: number): number {
  const margin = parseCutMargin(marginMm);
  if (margin === null) throw new Error(`The cut line margin must be from ${CUT_MARGIN_MIN_MM} to ${CUT_MARGIN_MAX_MM} mm.`);
  return Math.round(margin * 10);
}

/**
 * Smallest spacing between designs on a sticker sheet, in whole millimetres: twice the cut margin
 * plus 1 mm, rounded up. Each cut line sits one margin outside its design, so two neighbouring cut
 * lines stay at least 1 mm apart and never touch.
 */
export function stickerSpacingMm(marginMm: number): number {
  return Math.ceil((2 * marginTenths(marginMm) + CUT_LINE_CLEARANCE_MM * 10) / 10);
}

/** Smallest edge margin on a sticker sheet, in whole millimetres: the cut margin plus 1 mm, rounded up. */
export function stickerEdgeMarginMm(marginMm: number): number {
  return Math.ceil((marginTenths(marginMm) + CUT_LINE_CLEARANCE_MM * 10) / 10);
}

/**
 * Raises the spacing and edge margin of a pack to the sticker sheet minimums when cut lines are on
 * (`cutMarginMm` is a number). Without cut lines the input comes back unchanged.
 */
export function withStickerRules<T extends { spacingMm: number; edgeMarginMm: number }>(input: T, cutMarginMm: number | null | undefined): T {
  if (cutMarginMm === null || cutMarginMm === undefined) return input;
  const spacingMm = Math.max(input.spacingMm, stickerSpacingMm(cutMarginMm));
  const edgeMarginMm = Math.max(input.edgeMarginMm, stickerEdgeMarginMm(cutMarginMm));
  return spacingMm === input.spacingMm && edgeMarginMm === input.edgeMarginMm ? input : { ...input, spacingMm, edgeMarginMm };
}

/** One closed cut path for one placed design, in sheet millimetres (x across the film, y down it). */
export interface CutPath {
  itemId: string;
  instance: number;
  points: { x: number; y: number }[]; // the path closes from the last point back to the first
}

// Print-ready PDF export with pdf-lib (MIT, no network use). Works in the browser worker and in Node tests.
// Each original PNG/JPG is embedded once and drawn at every placement. The sheet is never rasterised,
// so the printer receives the designs at their full original resolution.
//
// Page size = film width × packed length, in points (1 pt = 1/72 inch = 25.4/72 mm).
//
// Sticker sheets: with `cutPaths`, each sticker's cut path is stroked on top of the artwork in a
// spot colour named CutContour (a Separation colour space with a 100% magenta alternate), 0.25 pt
// wide, no fill, set to overprint. Print-and-cut software (Roland VersaWorks, Mimaki, Summa) reads
// that colour name as the cut line and does not print it.

import {
  LineCapStyle,
  LineJoinStyle,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFOperator,
  PDFOperatorNames,
  clip,
  closePath,
  concatTransformationMatrix,
  drawObject,
  endPath,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  setGraphicsState,
  setLineCap,
  setLineJoin,
  setLineWidth,
  stroke,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";
import type { StripPackResult } from "./contract";
import { CUT_CONTOUR_NAME, type CutPath } from "./cut-rules";
import { imagePixelToSheetMm } from "./geometry";
import { detectFormat } from "./png";
import type { PixelBox } from "./trim";

export const POINTS_PER_MM = 72 / 25.4;
/** Stroke width of the cut lines, in points. */
export const CUT_LINE_WIDTH_PT = 0.25;

// The parts of a DesignAsset the PDF needs. Any DesignAsset satisfies this.
export interface PdfDesignInfo {
  trimmed: PixelBox;
}

export interface PdfExportOptions {
  // Visible box per item id. Without it, the whole image fills the placement.
  designs?: Map<string, PdfDesignInfo>;
  title?: string;
  /** Sticker sheets: one closed cut path per sticker, in sheet millimetres (cut-lines.ts). */
  cutPaths?: CutPath[];
}

/** Rounds a coordinate in points to 0.01 pt, which keeps the content stream short. */
const pt = (value: number) => Math.round(value * 100) / 100;

/**
 * Strokes the cut paths in the CutContour spot colour, on top of everything already on the page.
 * The colour space and its tint transform are built with pdf-lib's own PDFDict and PDFArray objects.
 */
function drawCutContour(doc: PDFDocument, page: PDFPage, paths: CutPath[], lengthMm: number) {
  const k = POINTS_PER_MM;
  const context = doc.context;
  // [/Separation /CutContour /DeviceCMYK tint]: tint 1 shows as 100% magenta where the spot colour is missing.
  const tint = context.register(context.obj({ FunctionType: 2, Domain: [0, 1], C0: [0, 0, 0, 0], C1: [0, 1, 0, 0], N: 1 }));
  const separation = context.register(
    context.obj([PDFName.of("Separation"), PDFName.of(CUT_CONTOUR_NAME), PDFName.of("DeviceCMYK"), tint]),
  );
  const resources = page.node.normalizedEntries().Resources;
  let spaces = resources.lookupMaybe(PDFName.of("ColorSpace"), PDFDict);
  if (!spaces) {
    spaces = context.obj({});
    resources.set(PDFName.of("ColorSpace"), spaces);
  }
  const spaceName = PDFName.of(CUT_CONTOUR_NAME);
  spaces.set(spaceName, separation);
  // Overprint, so the cut line never knocks a white line out of the artwork in a preview or proof.
  const overprint = page.node.newExtGState("GS", context.obj({ Type: "ExtGState", OP: true }));

  const operators: PDFOperator[] = [
    pushGraphicsState(),
    setGraphicsState(overprint),
    PDFOperator.of(PDFOperatorNames.StrokingColorspace, [spaceName]),
    PDFOperator.of(PDFOperatorNames.StrokingColorN, [PDFNumber.of(1)]),
    setLineWidth(CUT_LINE_WIDTH_PT),
    setLineJoin(LineJoinStyle.Round),
    setLineCap(LineCapStyle.Round),
  ];
  for (const path of paths) {
    path.points.forEach((point, index) => operators.push((index === 0 ? moveTo : lineTo)(pt(point.x * k), pt((lengthMm - point.y) * k))));
    operators.push(closePath(), stroke());
  }
  operators.push(popGraphicsState());
  // In batches: a sheet of stickers can have tens of thousands of points, more than one call's arguments.
  for (let start = 0; start < operators.length; start += 2_000) page.pushOperators(...operators.slice(start, start + 2_000));
}

// `assets` holds the original file bytes, keyed by the placement's itemId.
export async function exportPdf(
  result: StripPackResult,
  assets: Map<string, Uint8Array>,
  options: PdfExportOptions = {},
): Promise<Blob> {
  const k = POINTS_PER_MM;
  const lengthMm = result.lengthMm;
  const doc = await PDFDocument.create();
  doc.setTitle(options.title ?? "Layout Foundry gang sheet");
  doc.setCreator("Layout Foundry");
  doc.setProducer("Layout Foundry");
  const page = doc.addPage([result.filmWidthMm * k, lengthMm * k]);

  // Embed each design once, however many copies are placed.
  const embedded = new Map<string, { image: PDFImage; name: ReturnType<typeof page.node.newXObject> }>();
  const embed = async (itemId: string) => {
    const cached = embedded.get(itemId);
    if (cached) return cached;
    const bytes = assets.get(itemId);
    if (!bytes) throw new Error(`No image was supplied for design "${itemId}".`);
    const format = detectFormat(bytes);
    if (format === "unknown") throw new Error(`Design "${itemId}" is not a PNG or JPG.`);
    const image = format === "png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const entry = { image, name: page.node.newXObject("Image", image.ref) };
    embedded.set(itemId, entry);
    return entry;
  };

  for (const placement of result.placements) {
    const { image, name } = await embed(placement.itemId);
    const W = image.width;
    const H = image.height;
    const trimmed = options.designs?.get(placement.itemId)?.trimmed ?? { x: 0, y: 0, width: W, height: H };

    // Pixel grid -> sheet mm (y down). See geometry.ts.
    const m = imagePixelToSheetMm(placement, trimmed);
    // PDF draws an image into the unit square with v pointing up (v = 1 is the top row),
    // and PDF's y axis points up from the bottom of the page. Substituting px = W·u, py = H·(1 − v)
    // and Y = L − y gives this matrix in points:
    const A = k * m.a * W;
    const B = -k * m.b * W;
    const C = -k * m.c * H;
    const D = k * m.d * H;
    const E = k * (m.c * H + m.e);
    const F = k * (lengthMm - m.d * H - m.f);

    page.pushOperators(
      pushGraphicsState(),
      // Clip to the placement so the trimmed-away transparent border never spills onto neighbours.
      rectangle(placement.xMm * k, (lengthMm - placement.yMm - placement.heightMm) * k, placement.widthMm * k, placement.heightMm * k),
      clip(),
      endPath(),
      concatTransformationMatrix(A, B, C, D, E, F),
      drawObject(name),
      popGraphicsState(),
    );
  }

  if (options.cutPaths && options.cutPaths.length > 0) drawCutContour(doc, page, options.cutPaths, lengthMm);

  const bytes = await doc.save();
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
}

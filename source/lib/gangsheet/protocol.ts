// Typed messages between the page and workers/gangsheet.worker.ts.
// Every request carries a requestId; the worker answers with the same id, or with an "error" message.
// File bytes go in as transferable ArrayBuffers; results come back as DesignAsset data or Blobs.
// Nothing here is ever sent over the network.

import type { StripPackInput } from "../../packages/engine/strip";
import type { CleanUpChoice, CleanUpState } from "./clean-up-rules";
import type { StripPackResult } from "./contract";
import type { CutPath } from "./cut-rules";
import type { OpacityMap } from "./shape-mask";
import type { DesignAsset } from "./types";

export interface ImportFile {
  id: string;            // becomes the DesignAsset id and the engine's item id
  fileName: string;
  // An ArrayBuffer (transfer it: postMessage(message, [file.bytes])), or a Blob such as the File
  // itself, which the worker reads so the page's main thread does no reading.
  bytes: ArrayBuffer | Blob;
}

export interface FilmSettings {
  filmWidthMm: number;
  edgeMarginMm: number;
}

export type GangsheetRequest =
  // thumbnails: false skips the design list thumbnails, for a page that shows none.
  | { type: "import"; requestId: number; files: ImportFile[]; film?: FilmSettings; thumbnails?: boolean }
  // Set the print width for a design (for example one with no DPI in the file). Height keeps the aspect ratio.
  | { type: "set-width"; requestId: number; id: string; widthMm: number }
  // Clean-up (clean-up.ts): remove a plain background and make faint pixels solid or clear. The worker
  // runs the chosen steps on a fresh copy of the original file, which it never changes, so a choice of
  // both steps off restores the design exactly. Layout, previews and every export then use the result.
  // before: true also returns a small picture of the original, for a page that has none.
  | { type: "clean-up"; requestId: number; id: string; choice: CleanUpChoice; before?: boolean }
  // Sticker sheets: with cutMarginMm (0 to 5 mm), a PDF also gets the cut paths in the CutContour spot
  // colour, and a PNG export also returns an SVG file of the cut paths at the sheet's size.
  | { type: "export"; requestId: number; format: "png" | "pdf"; result: StripPackResult; dpi?: number; cutMarginMm?: number }
  // Shape-aware packing: the worker builds a mask for each imported design from its opaque pixels and runs
  // both packers. Items with no imported image are packed as solid rectangles. cellMm defaults to 1.
  // With cutMarginMm, each mask is the sticker's filled shape, and spacing and edge margin are raised to
  // the sticker sheet minimums (cut-rules.ts).
  | { type: "pack"; requestId: number; input: StripPackInput; cellMm?: number; cutMarginMm?: number }
  // The cut path of every placement on a sheet, in sheet millimetres, for drawing on a preview.
  // A design that is not in the worker (a restored layout) is cut as a rounded rectangle.
  | { type: "cut-paths"; requestId: number; result: StripPackResult; cutMarginMm: number }
  // Free decoded images held by the worker. Omit ids to free everything.
  | { type: "release"; requestId: number; ids?: string[] };

export interface ImportFailure {
  id: string;
  fileName: string;
  message: string;
}

export interface ExportedFile {
  fileName: string;
  blob: Blob;
}

export type GangsheetResponse =
  // `opacity` holds a small map of where each imported design has ink (at most 64 KB each),
  // keyed by id, so the page can hand it to the hub's compare worker for shape-aware packing.
  // `thumbnails` holds a small PNG of each imported design, keyed by id, when the worker can make one
  // (THUMBNAIL_PX on its longest side), so the page never has to decode the full-size file to show it.
  // `cleanUp` says, for each design, whether it has a plain background and how many faint pixels it has.
  | {
      type: "imported";
      requestId: number;
      assets: DesignAsset[];
      failures: ImportFailure[];
      opacity: Record<string, OpacityMap>;
      thumbnails?: Record<string, Blob>;
      cleanUp: Record<string, CleanUpState>;
    }
  | { type: "resized"; requestId: number; asset: DesignAsset }
  // The design after a clean-up choice: its new size and ink map, what changed, and small pictures
  // after the change and (with `before`) of the original, when the worker can make them.
  | { type: "cleaned"; requestId: number; asset: DesignAsset; opacity: OpacityMap; cleanUp: CleanUpState; after?: Blob; before?: Blob }
  // A clean-up request skipped because a newer one for the same design was already waiting.
  | { type: "superseded"; requestId: number }
  // With cutMarginMm on a PNG export, the last file is the SVG of the cut paths (`image/svg+xml`).
  | { type: "exported"; requestId: number; format: "png" | "pdf"; files: ExportedFile[] }
  | { type: "cut-paths"; requestId: number; paths: CutPath[] }
  | { type: "released"; requestId: number; remaining: number }
  // `result` is never longer than the rectangle layout. `chosen` says which packer produced it;
  // with "shapes", placement boxes may overlap where designs are transparent.
  | {
      type: "packed";
      requestId: number;
      result: StripPackResult;
      chosen: "rectangles" | "shapes";
      rectanglesLengthMm: number;
      shapesSkipped: string | null;
    }
  | { type: "error"; requestId: number; message: string };

// Where a design's pixels land on the sheet. Shared by the PDF and PNG exports so both give the same layout.
//
// Coordinates follow the contract: origin at the top-left of the film, x across the width, y down the length.
// A rotated placement is the design turned 90° clockwise: the design's top edge ends up on the right-hand side.

import type { StripPlacement } from "./contract";
import type { PixelBox } from "./trim";

// A 2D affine map: (u, v) -> (a*u + c*v + e, b*u + d*v + f). Same layout as PDF's `cm` operator and canvas setTransform.
export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

// Maps a point inside the visible box, given as fractions (s across, t down, each 0..1),
// to sheet millimetres (x across, y down).
export function visibleToSheetMm(placement: StripPlacement, s: number, t: number): { x: number; y: number } {
  const { xMm, yMm, widthMm, heightMm, rotated } = placement;
  if (!rotated) return { x: xMm + s * widthMm, y: yMm + t * heightMm };
  // Clockwise: design top-left (0,0) -> placement top-right; design "down" runs right-to-left.
  return { x: xMm + (1 - t) * widthMm, y: yMm + s * heightMm };
}

// Affine map from the full image's pixel grid (px across, py down) to sheet millimetres (x across, y down).
// The trimmed box is what fills the placement; pixels outside it fall outside and are clipped by the caller.
export function imagePixelToSheetMm(placement: StripPlacement, trimmed: PixelBox): Affine {
  const at = (px: number, py: number) =>
    visibleToSheetMm(placement, (px - trimmed.x) / trimmed.width, (py - trimmed.y) / trimmed.height);
  const o = at(0, 0);
  const ux = at(1, 0);
  const uy = at(0, 1);
  return { a: ux.x - o.x, b: ux.y - o.y, c: uy.x - o.x, d: uy.y - o.y, e: o.x, f: o.y };
}

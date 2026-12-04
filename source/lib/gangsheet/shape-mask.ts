// Coarse occupancy masks for shape-aware packing (packages/engine/shape-strip.ts).
// Pure functions over raw RGBA buffers (4 bytes per pixel, row by row), so they run in Node tests and in the worker.
//
// Every step is conservative: a mask cell is set when ANY pixel that touches it has alpha above the threshold.
// So the mask can be slightly larger than the ink, never smaller, and packed designs never touch.

import type { ShapeMask } from "../../packages/engine/shape-strip";
import type { PixelBox } from "./trim";

// A small binary copy of a design's visible box. Keep this after import instead of the full image:
// masks for any print size can be built from it, for example after the user changes the width.
export interface OpacityMap {
  width: number;
  height: number;
  opaque: Uint8Array; // width × height; 1 = some ink in this area
}

// Largest side of an opacity map. 256 keeps each map at 64 KB or less and is finer than a 2 mm cell
// for designs up to about 50 cm on a side.
export const OPACITY_MAP_MAX_SIDE = 256;

// Range of target indices [first, last] touched by source index i when `from` units map onto `to` units.
// Source i covers [i·to/from, (i+1)·to/from) in target units. Integer maths only.
function span(i: number, from: number, to: number, limit: number): [number, number] {
  const first = Math.floor((i * to) / from);
  const last = Math.min(limit - 1, Math.ceil(((i + 1) * to) / from) - 1);
  return [first, last];
}

// Downsamples the visible box of an RGBA image into an opacity map (logical OR over each area).
export function opacityMapFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  imageWidth: number,
  imageHeight: number,
  box: PixelBox = { x: 0, y: 0, width: imageWidth, height: imageHeight },
  maxSide = OPACITY_MAP_MAX_SIDE,
  alphaThreshold = 0,
): OpacityMap {
  if (rgba.length < imageWidth * imageHeight * 4) throw new Error("The pixel buffer is smaller than width × height × 4.");
  if (box.x < 0 || box.y < 0 || box.width < 1 || box.height < 1 || box.x + box.width > imageWidth || box.y + box.height > imageHeight) {
    throw new Error("The visible box must lie inside the image.");
  }
  // Keep the aspect ratio; never upsample.
  const scale = Math.min(1, maxSide / Math.max(box.width, box.height));
  const width = Math.max(1, Math.ceil(box.width * scale));
  const height = Math.max(1, Math.ceil(box.height * scale));
  const opaque = new Uint8Array(width * height);

  // Precompute which map columns each source column touches.
  const colFirst = new Int32Array(box.width);
  const colLast = new Int32Array(box.width);
  for (let i = 0; i < box.width; i++) [colFirst[i], colLast[i]] = span(i, box.width, width, width);

  for (let j = 0; j < box.height; j++) {
    const [rowFirst, rowLast] = span(j, box.height, height, height);
    const rowStart = ((box.y + j) * imageWidth + box.x) * 4 + 3;
    for (let i = 0; i < box.width; i++) {
      if (rgba[rowStart + i * 4] <= alphaThreshold) continue;
      for (let r = rowFirst; r <= rowLast; r++) {
        for (let c = colFirst[i]; c <= colLast[i]; c++) opaque[r * width + c] = 1;
      }
    }
  }
  return { width, height, opaque };
}

// Builds the engine mask for a design printed at widthMm × heightMm, with square cells of cellMm.
// The map is stretched over the whole print size, exactly as the export stretches the trimmed image.
export function shapeMaskFromOpacity(map: OpacityMap, widthMm: number, heightMm: number, cellMm: number): ShapeMask {
  for (const [value, name] of [[widthMm, "Width"], [heightMm, "Height"], [cellMm, "Cell size"]] as const) {
    if (!Number.isSafeInteger(value) || value < 1) throw new Error(`${name} must be a whole number of millimetres.`);
  }
  const cols = Math.ceil(widthMm / cellMm);
  const rows = Math.ceil(heightMm / cellMm);
  const cells = new Uint8Array(cols * rows);
  // Map pixel i covers [i·widthMm/mapWidth, …) mm, which is [i·widthMm/(mapWidth·cellMm), …) cells.
  for (let j = 0; j < map.height; j++) {
    const [rowFirst, rowLast] = span(j, map.height * cellMm, heightMm, rows);
    for (let i = 0; i < map.width; i++) {
      if (map.opaque[j * map.width + i] === 0) continue;
      const [colFirst, colLast] = span(i, map.width * cellMm, widthMm, cols);
      for (let r = rowFirst; r <= rowLast; r++) {
        for (let c = colFirst; c <= colLast; c++) cells[r * cols + c] = 1;
      }
    }
  }
  return { cellMm, cols, rows, cells };
}

// One step from RGBA pixels to an engine mask, using the full resolution of the visible box.
export function shapeMaskFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  imageWidth: number,
  imageHeight: number,
  box: PixelBox,
  widthMm: number,
  heightMm: number,
  cellMm: number,
  alphaThreshold = 0,
): ShapeMask {
  const map = opacityMapFromRgba(rgba, imageWidth, imageHeight, box, Math.max(box.width, box.height), alphaThreshold);
  return shapeMaskFromOpacity(map, widthMm, heightMm, cellMm);
}

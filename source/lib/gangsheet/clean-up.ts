// On-device design clean-up: a plain background made see-through, and faint pixels made solid or clear.
// Pure functions over raw RGBA buffers (4 bytes per pixel, row by row, straight alpha), so they run in
// Node tests and in the workers. The original file is never changed: the worker keeps it and runs
// these steps on a fresh decoded copy each time a choice changes (worker-core.ts).
//
// Background: a flood fill from the image edges through opaque pixels within the tolerance of the
// edge colour, 4-connected, so only background joined to the edges goes. A same-coloured area that
// the design encloses (the white of an eye inside a face) is never reached, so it stays.
//
// Faint pixels: pixels with alpha above 0 and below 255. DTF prints them as a speckled or weak patch.
// Every anti-aliased edge has a band of them, which prints as a normal edge, so those are left out:
// a partly see-through pixel is in the edge band when both a fully clear pixel (or the image edge)
// and a fully solid pixel lie within EDGE_BAND_PX pixels of it. Why 2 px (measured in clean-up.test.ts):
// - anti-aliasing leaves a 1 px band, and a 2x downscale a 2 px one; at 300 DPI 2 px is 0.17 mm;
// - without the rule, every clean logo would carry a warning: an anti-aliased circle of 100 px radius
//   has 1.9% partly see-through pixels, one of 10 px radius 14.5%, slanted 60 px lettering 7.7%;
// - with it, those count 0% (the lettering 0.01%), while a 20 px soft shadow is counted in full and
//   a semi-transparent fill keeps every pixel. Edges softer than 2 px start to count: 1.6% for a
//   3 px ramp round a 100 px circle, 5.6% for a 4 px ramp.

import {
  BACKGROUND_TOLERANCE_DEFAULT,
  EDGE_BAND_PX,
  initialCleanUp,
  PLAIN_EDGE_PERCENT,
  thresholdAlpha,
  toleranceLevels,
  type CleanUpChoice,
  type CleanUpState,
  type PixelReport,
  type Rgb,
} from "./clean-up-rules";

export * from "./clean-up-rules";

function checkBuffer(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) throw new Error("Image size must be whole pixels, at least 1 × 1.");
  if (rgba.length < width * height * 4) throw new Error("The pixel buffer is smaller than width × height × 4.");
}

/** Calls `visit` with the index of every pixel on the image's edge, once each. */
function forEachEdgePixel(width: number, height: number, visit: (pixel: number) => void) {
  for (let x = 0; x < width; x++) visit(x);
  if (height > 1) for (let x = 0; x < width; x++) visit((height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) {
    visit(y * width);
    if (width > 1) visit(y * width + width - 1);
  }
}

function median(histogram: Uint32Array, count: number): number {
  let seen = 0;
  for (let value = 0; value < 256; value++) {
    seen += histogram[value];
    if (seen * 2 >= count) return value;
  }
  return 255;
}

/**
 * The plain colour round the edges, or null. Every edge pixel must be fully solid (a design with a
 * transparent edge has no background to remove), and at least PLAIN_EDGE_PERCENT of them must lie
 * within the tolerance of their median colour. A JPG photo with a busy edge is not offered.
 */
export function findPlainBackground(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  tolerancePercent = BACKGROUND_TOLERANCE_DEFAULT,
): Rgb | null {
  checkBuffer(rgba, width, height);
  const r = new Uint32Array(256);
  const g = new Uint32Array(256);
  const b = new Uint32Array(256);
  let count = 0;
  let opaque = true;
  forEachEdgePixel(width, height, (pixel) => {
    const o = pixel * 4;
    if (rgba[o + 3] !== 255) opaque = false;
    r[rgba[o]]++;
    g[rgba[o + 1]]++;
    b[rgba[o + 2]]++;
    count++;
  });
  if (!opaque) return null;
  const colour = { r: median(r, count), g: median(g, count), b: median(b, count) };
  const t = toleranceLevels(tolerancePercent);
  let near = 0;
  forEachEdgePixel(width, height, (pixel) => {
    const o = pixel * 4;
    if (Math.abs(rgba[o] - colour.r) <= t && Math.abs(rgba[o + 1] - colour.g) <= t && Math.abs(rgba[o + 2] - colour.b) <= t) near++;
  });
  return near * 100 >= count * PLAIN_EDGE_PERCENT ? colour : null;
}

/**
 * Makes the background see-through, in place: a scanline flood fill from every edge pixel through
 * 4-connected, fully solid pixels within `tolerancePercent` of `colour`. A cleared pixel keeps the
 * background colour with alpha 0, so the file compresses well and a resampled edge blends towards
 * the colour it had. Returns the number of pixels cleared.
 */
export function removePlainBackground(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  colour: Rgb,
  tolerancePercent: number,
): number {
  checkBuffer(rgba, width, height);
  const t = toleranceLevels(tolerancePercent);
  const { r: R, g: G, b: B } = colour;
  // A cleared pixel has alpha 0, so it never matches again: the buffer is its own visited mark.
  const matches = (pixel: number) => {
    const o = pixel * 4;
    return rgba[o + 3] === 255 && Math.abs(rgba[o] - R) <= t && Math.abs(rgba[o + 1] - G) <= t && Math.abs(rgba[o + 2] - B) <= t;
  };
  const total = width * height;
  const stack: number[] = [];
  let removed = 0;
  // Pushes one seed for each run of matching pixels in [first, last] of one row.
  const seedRuns = (first: number, last: number) => {
    let inRun = false;
    for (let pixel = first; pixel <= last; pixel++) {
      if (matches(pixel)) {
        if (!inRun) stack.push(pixel);
        inRun = true;
      } else inRun = false;
    }
  };
  forEachEdgePixel(width, height, (seed) => {
    if (!matches(seed)) return;
    stack.push(seed);
    while (stack.length > 0) {
      const pixel = stack.pop() as number;
      if (!matches(pixel)) continue;
      const rowStart = pixel - (pixel % width);
      let left = pixel;
      let right = pixel;
      while (left > rowStart && matches(left - 1)) left--;
      while (right < rowStart + width - 1 && matches(right + 1)) right++;
      for (let p = left; p <= right; p++) {
        const o = p * 4;
        rgba[o] = R;
        rgba[o + 1] = G;
        rgba[o + 2] = B;
        rgba[o + 3] = 0;
      }
      removed += right - left + 1;
      if (rowStart > 0) seedRuns(left - width, right - width);
      if (rowStart + width < total) seedRuns(left + width, right + width);
    }
  });
  return removed;
}

export interface FaintScan {
  faint: number;
  visible: number;
  solid: number;
  clear: number;
}

/**
 * Counts faint pixels (outside the edge band) and visible pixels. With `thresholdPercent`, each faint
 * pixel also becomes solid (alpha 255) at or above the threshold and clear (alpha 0) below it, in
 * place; its colour is kept. Edge-band pixels are never changed, so smooth edges stay smooth.
 * The band test reads the alpha the image had before this call: five rows of it are kept aside, so
 * a pixel changed in one row never changes the verdict for the next.
 */
export function scanFaintPixels(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  thresholdPercent: number | null = null,
): FaintScan {
  checkBuffer(rgba, width, height);
  const total = width * height;
  let visible = 0;
  let partial = 0;
  for (let i = 3, end = total * 4; i < end; i += 4) {
    const a = rgba[i];
    if (a > 0) {
      visible++;
      if (a < 255) partial++;
    }
  }
  const scan: FaintScan = { faint: 0, visible, solid: 0, clear: 0 };
  if (partial === 0) return scan;

  const fix = thresholdPercent === null ? null : thresholdAlpha(thresholdPercent);
  const band = EDGE_BAND_PX;
  const span = 2 * band + 1;
  const rows = Array.from({ length: span }, () => new Uint8Array(width));
  const load = (y: number) => {
    const row = rows[y % span];
    for (let x = 0, o = y * width * 4 + 3; x < width; x++, o += 4) row[x] = rgba[o];
  };
  // For rows dense with partial pixels: whether each column of the window holds a clear or a solid pixel.
  const clearColumn = new Uint8Array(width);
  const solidColumn = new Uint8Array(width);

  const decide = (y: number, x: number, a: number, clearNear: boolean, solidNear: boolean) => {
    if (clearNear && solidNear) return; // anti-aliased edge band
    scan.faint++;
    if (fix === null) return;
    const o = (y * width + x) * 4 + 3;
    if (a >= fix) {
      rgba[o] = 255;
      scan.solid++;
    } else {
      rgba[o] = 0;
      scan.clear++;
    }
  };

  for (let y = 0; y < Math.min(height, band); y++) load(y);
  for (let y = 0; y < height; y++) {
    if (y + band < height) load(y + band);
    const alpha = rows[y % span];
    let partialInRow = 0;
    for (let x = 0; x < width; x++) if (alpha[x] !== 0 && alpha[x] !== 255) partialInRow++;
    if (partialInRow === 0) continue;
    // Rows outside the image are clear film.
    const rowNearEdge = y < band || y >= height - band;

    if (partialInRow * span * span <= 8 * width) {
      // Few partial pixels: look at each one's window.
      for (let x = 0; x < width; x++) {
        const a = alpha[x];
        if (a === 0 || a === 255) continue;
        let clearNear = rowNearEdge || x < band || x >= width - band;
        let solidNear = false;
        for (let dy = -band; dy <= band && !(clearNear && solidNear); dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= height) continue;
          const row = rows[yy % span];
          for (let xx = Math.max(0, x - band), last = Math.min(width - 1, x + band); xx <= last; xx++) {
            const v = row[xx];
            if (v === 0) clearNear = true;
            else if (v === 255) solidNear = true;
          }
        }
        decide(y, x, a, clearNear, solidNear);
      }
      continue;
    }

    // Many partial pixels: summarise each column of the window, then slide along the row.
    clearColumn.fill(rowNearEdge ? 1 : 0);
    solidColumn.fill(0);
    for (let yy = Math.max(0, y - band), last = Math.min(height - 1, y + band); yy <= last; yy++) {
      const row = rows[yy % span];
      for (let x = 0; x < width; x++) {
        const v = row[x];
        if (v === 0) clearColumn[x] = 1;
        else if (v === 255) solidColumn[x] = 1;
      }
    }
    let clearSum = 0;
    let solidSum = 0;
    for (let x = 0; x <= band && x < width; x++) {
      clearSum += clearColumn[x];
      solidSum += solidColumn[x];
    }
    for (let x = 0; x < width; x++) {
      const a = alpha[x];
      if (a !== 0 && a !== 255) decide(y, x, a, clearSum > 0 || x < band || x >= width - band, solidSum > 0);
      const enter = x + band + 1;
      if (enter < width) {
        clearSum += clearColumn[enter];
        solidSum += solidColumn[enter];
      }
      const leave = x - band;
      if (leave >= 0) {
        clearSum -= clearColumn[leave];
        solidSum -= solidColumn[leave];
      }
    }
  }
  return scan;
}

/** What a design looks like at import: its plain background, if any, and its faint pixels. */
export function analysePixels(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number): PixelReport {
  const { faint, visible } = scanFaintPixels(rgba, width, height);
  return { background: findPlainBackground(rgba, width, height), faintPixels: faint, visiblePixels: visible };
}

export interface CleanUpResult {
  state: CleanUpState;
  /** True when any pixel changed, so the design needs a cleaned copy of its file. */
  changed: boolean;
  /** Set when a step would leave no ink at all: the buffer has been changed and must be thrown away. */
  emptiedBy: "background" | "faint" | null;
}

/**
 * Runs the chosen steps on a decoded copy of the original, in place: background removal first, then
 * the faint pixel step on what is left. `report` is the original's analysis (analysePixels).
 * Background removal is applied only when the original has a plain background.
 */
export function applyCleanUp(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  requested: CleanUpChoice,
  report: PixelReport,
): CleanUpResult {
  const choice: CleanUpChoice = {
    backgroundTolerance: report.background ? requested.backgroundTolerance : null,
    faintThreshold: requested.faintThreshold,
  };
  const state: CleanUpState = { ...initialCleanUp(report), choice };
  if (choice.backgroundTolerance !== null && report.background) {
    state.backgroundRemoved = removePlainBackground(rgba, width, height, report.background, choice.backgroundTolerance);
    // Every cleared pixel was solid, so it was visible.
    if (state.backgroundRemoved >= report.visiblePixels) return { state, changed: true, emptiedBy: "background" };
  }
  if (state.backgroundRemoved > 0 || choice.faintThreshold !== null) {
    const scan = scanFaintPixels(rgba, width, height, choice.faintThreshold);
    state.faintPixels = scan.faint;
    state.visiblePixels = scan.visible;
    state.faintSolid = scan.solid;
    state.faintClear = scan.clear;
    if (scan.clear >= scan.visible) return { state, changed: true, emptiedBy: "faint" };
  }
  return { state, changed: state.backgroundRemoved > 0 || state.faintSolid + state.faintClear > 0, emptiedBy: null };
}

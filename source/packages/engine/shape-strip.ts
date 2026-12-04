/**
 * Shape-aware strip packer: an additive mode beside `packStrip`.
 *
 * Each design may carry a coarse occupancy mask: a grid of square cells, each
 * `cellMm` whole millimetres, where a set cell means "this part of the design
 * may hold ink". Designs are placed on a film grid of the same cell size, so a
 * design can sit in the transparent space of another one. Designs without a
 * mask are treated as solid rectangles.
 *
 * The result has the same `StripPackResult` shape as `packStrip`. Placement
 * boxes may now overlap, but opaque cells never come closer than the spacing.
 * The result is an efficient layout, not a proven minimum. All maths uses
 * integer millimetres; grid positions are whole cells.
 *
 * Spacing model: the new design's mask is dilated by ceil(spacing / cell)
 * cells in every direction before it is tested against the opaque cells
 * already placed. Two opaque cells from different designs are therefore at
 * least `spacingMm` apart across or along the film. The edge margin still
 * applies to each design's full box.
 *
 * Rotation matches the export (lib/gangsheet/geometry.ts): 90° clockwise, so a
 * design point (u, v) lands at (heightMm − v, u) inside the rotated box.
 */

import {
  StripPackError,
  expandInstances,
  fitsWidth,
  packStrip,
  tooWideIds,
  validateStripInput,
  type PackInstance,
  type StripItemInput,
  type StripPackInput,
  type StripPackResult,
  type StripPlacement,
} from "./strip";

/** Coarse occupancy grid for one design, row by row from the top-left of its box. */
export interface ShapeMask {
  cellMm: number; // side of one square cell, whole millimetres
  cols: number; // must equal ceil(widthMm / cellMm)
  rows: number; // must equal ceil(heightMm / cellMm)
  cells: Uint8Array | number[]; // rows × cols values; non-zero means the cell may hold ink
}

export interface ShapeItemInput extends StripItemInput {
  mask?: ShapeMask; // omitted: the design is treated as a solid rectangle
}

export interface ShapePackInput extends StripPackInput {
  cellMm: number; // grid cell size for this pack; every mask must use it
  items: ShapeItemInput[];
}

/**
 * Default cell size. 1 mm keeps spacing exact for any whole-millimetre gap; with
 * 2 mm cells a 5 mm gap is rounded up to 6 mm, which can cost a design per row.
 */
export const SHAPE_DEFAULT_CELL_MM = 1;
/** Largest accepted cell size, in millimetres. */
export const SHAPE_MAX_CELL_MM = 50;
/**
 * Above this many design copies, `packStripBest` skips the shape packer and
 * returns the rectangle layout, so the page stays responsive.
 */
export const SHAPE_MAX_INSTANCES = 400;
/** Above this many grid columns across the film, `packStripBest` skips the shape packer. */
export const SHAPE_MAX_GRID_COLUMNS = 1_000;
/** Above this many mask cells per design (after dilation), `packStripBest` skips the shape packer. */
export const SHAPE_MAX_MASK_CELLS = 250_000;

// ---------------------------------------------------------------------------
// Masks
// ---------------------------------------------------------------------------

/** One orientation of a design, prepared for placement. */
interface Orientation {
  rotated: boolean;
  widthMm: number; // placed box width
  heightMm: number; // placed box height
  cols: number;
  rows: number;
  /** Opaque row runs per column: runs[c] = [start0, end0, start1, end1, ...] (end exclusive). */
  runs: number[][];
  /**
   * Column spans of the dilated mask, used for collision tests. Each entry is
   * [column offset from the design's first column, top row, end row (exclusive)].
   */
  spans: [number, number, number][];
  /**
   * A few of the spans (the longest, spread across the design). Any row that
   * fits all spans also fits these, so they give a cheap lower bound.
   */
  keySpans: [number, number, number][];
}

interface ShapeInstance extends PackInstance {
  orientations: Orientation[];
  opaqueCells: number; // for sorting
  inkAreaMm2: number; // area of opaque cells, clipped to the design box
}

function maskCell(mask: ShapeMask, r: number, c: number) {
  return mask.cells[r * mask.cols + c] !== 0;
}

/** A full mask for a design with no shape information. */
export function solidMask(widthMm: number, heightMm: number, cellMm: number): ShapeMask {
  const cols = Math.ceil(widthMm / cellMm);
  const rows = Math.ceil(heightMm / cellMm);
  return { cellMm, cols, rows, cells: new Uint8Array(cols * rows).fill(1) };
}

function validateMask(item: ShapeItemInput, cellMm: number) {
  const mask = item.mask;
  if (mask === undefined) return;
  const name = `Shape mask of "${item.id}"`;
  if (!mask || typeof mask !== "object") throw new StripPackError(`${name} must be an object.`);
  if (mask.cellMm !== cellMm) throw new StripPackError(`${name} must use the pack's ${cellMm} mm cells.`);
  if (mask.cols !== Math.ceil(item.widthMm / cellMm) || mask.rows !== Math.ceil(item.heightMm / cellMm)) {
    throw new StripPackError(`${name} does not match the design size.`);
  }
  if (!(mask.cells instanceof Uint8Array) && !Array.isArray(mask.cells)) {
    throw new StripPackError(`${name} needs a cells array.`);
  }
  if (mask.cells.length !== mask.cols * mask.rows) throw new StripPackError(`${name} has the wrong number of cells.`);
  let opaque = false;
  for (let i = 0; i < mask.cells.length; i += 1) {
    if (mask.cells[i] !== 0) {
      opaque = true;
      break;
    }
  }
  if (!opaque) throw new StripPackError(`${name} has no opaque cells, so there is nothing to print.`);
}

/**
 * Turns a mask 90° clockwise, as the export does. Cells at the far edge of a
 * design can be partial (the size need not be a whole number of cells), so each
 * cell is mapped as a millimetre rectangle and every cell it touches is set.
 * The rotated mask can therefore be slightly larger, never smaller.
 */
export function rotateMaskClockwise(mask: ShapeMask, widthMm: number, heightMm: number): ShapeMask {
  const k = mask.cellMm;
  const cols = Math.ceil(heightMm / k); // rotated width is the design height
  const rows = Math.ceil(widthMm / k);
  const cells = new Uint8Array(cols * rows);
  for (let r = 0; r < mask.rows; r += 1) {
    // Design rows cover v in [r·k, min((r+1)·k, h)); rotated x = h − v.
    const x0 = heightMm - Math.min((r + 1) * k, heightMm);
    const x1 = heightMm - r * k;
    const c0 = Math.floor(x0 / k);
    const c1 = Math.min(cols - 1, Math.ceil(x1 / k) - 1);
    for (let c = 0; c < mask.cols; c += 1) {
      if (!maskCell(mask, r, c)) continue;
      // Design column c covers u in [c·k, min((c+1)·k, w)); rotated y = u, which is already cell-aligned.
      for (let cc = c0; cc <= c1; cc += 1) cells[c * cols + cc] = 1;
    }
  }
  return { cellMm: k, cols, rows, cells };
}

/** Builds the run lists and dilated column spans for one orientation. */
function prepareOrientation(mask: ShapeMask, widthMm: number, heightMm: number, rotated: boolean, d: number): Orientation {
  const { cols, rows } = mask;
  const runs: number[][] = [];
  const top = new Array<number>(cols).fill(Number.MAX_SAFE_INTEGER);
  const bottom = new Array<number>(cols).fill(-1);
  for (let c = 0; c < cols; c += 1) {
    const list: number[] = [];
    let r = 0;
    while (r < rows) {
      if (!maskCell(mask, r, c)) {
        r += 1;
        continue;
      }
      const start = r;
      while (r < rows && maskCell(mask, r, c)) r += 1;
      list.push(start, r);
    }
    runs.push(list);
    if (list.length > 0) {
      top[c] = list[0]; // first opaque row
      bottom[c] = list[list.length - 1]; // end of the last run (exclusive)
    }
  }

  // Dilated column c' (offset −d … cols−1+d) covers original columns c'−d … c'+d,
  // and extends d rows above and below them.
  const spans: [number, number, number][] = [];
  for (let c = -d; c < cols + d; c += 1) {
    let t = Number.MAX_SAFE_INTEGER;
    let b = -1;
    for (let o = Math.max(0, c - d); o <= Math.min(cols - 1, c + d); o += 1) {
      if (top[o] < t) t = top[o];
      if (bottom[o] > b) b = bottom[o];
    }
    if (b < 0) continue;
    spans.push([c, t - d, b + d]);
  }
  return { rotated, widthMm, heightMm, cols, rows, runs, spans, keySpans: pickKeySpans(spans) };
}

const KEY_SPAN_GROUPS = 8;

/** The longest span in each of a few column groups. */
function pickKeySpans(spans: [number, number, number][]) {
  if (spans.length <= KEY_SPAN_GROUPS) return spans;
  const out: [number, number, number][] = [];
  const size = Math.ceil(spans.length / KEY_SPAN_GROUPS);
  for (let g = 0; g < spans.length; g += size) {
    let best = spans[g];
    for (let i = g + 1; i < Math.min(spans.length, g + size); i += 1) {
      if (spans[i][2] - spans[i][1] > best[2] - best[1]) best = spans[i];
    }
    out.push(best);
  }
  return out;
}

function inkArea(mask: ShapeMask, widthMm: number, heightMm: number) {
  const k = mask.cellMm;
  let area = 0;
  let cells = 0;
  for (let r = 0; r < mask.rows; r += 1) {
    const ch = Math.min(k, heightMm - r * k);
    for (let c = 0; c < mask.cols; c += 1) {
      if (!maskCell(mask, r, c)) continue;
      cells += 1;
      area += ch * Math.min(k, widthMm - c * k);
    }
  }
  return { area, cells };
}

// ---------------------------------------------------------------------------
// Film occupancy: per grid column, a sorted list of merged opaque row runs.
// ---------------------------------------------------------------------------

class ColumnOccupancy {
  /** starts[c][i], ends[c][i]: disjoint, sorted, merged runs (end exclusive). */
  readonly starts: number[][];
  readonly ends: number[][];
  /** Largest gap between two runs of each column; a longer span can only go above or below all runs. */
  readonly maxInnerGap: Int32Array;
  /** Number of column checks made; a deterministic measure of work. */
  checks = 0;

  constructor(readonly columns: number) {
    this.starts = Array.from({ length: columns }, () => []);
    this.ends = Array.from({ length: columns }, () => []);
    this.maxInnerGap = new Int32Array(columns);
  }

  /** Index of the first run whose end is after `row`. */
  private firstAfter(c: number, row: number) {
    const ends = this.ends[c];
    let lo = 0;
    let hi = ends.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (ends[mid] <= row) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /** Smallest row ≥ `from` where `length` rows are free in column `c`. */
  nextFree(c: number, from: number, length: number) {
    this.checks += 1;
    const starts = this.starts[c];
    const ends = this.ends[c];
    const count = starts.length;
    if (count === 0 || from >= ends[count - 1]) return from;
    // Fast path: no inner gap is long enough, so the span fits before the first run or after the last.
    if (length > this.maxInnerGap[c]) return from + length <= starts[0] ? from : ends[count - 1];
    let row = from;
    for (let i = this.firstAfter(c, row); i < count; i += 1) {
      if (starts[i] >= row + length) return row;
      if (ends[i] > row) row = ends[i];
    }
    return row;
  }

  /** Marks rows [start, end) of column `c` as opaque, merging with touching runs. */
  add(c: number, start: number, end: number) {
    const starts = this.starts[c];
    const ends = this.ends[c];
    // First run that ends at or after `start` (touching runs merge).
    const i = this.firstAfter(c, start - 1);
    let j = i;
    let s = start;
    let e = end;
    while (j < starts.length && starts[j] <= e) {
      if (starts[j] < s) s = starts[j];
      if (ends[j] > e) e = ends[j];
      j += 1;
    }
    starts.splice(i, j - i, s);
    ends.splice(i, j - i, e);
    let gap = 0;
    for (let n = 1; n < starts.length; n += 1) gap = Math.max(gap, starts[n] - ends[n - 1]);
    this.maxInnerGap[c] = gap;
  }
}

// ---------------------------------------------------------------------------
// Packing
// ---------------------------------------------------------------------------

type ShapeRule = "lowest-bottom" | "lowest-top";
type ShapeSort = "ink" | "height" | "box-area" | "longest-side";

/**
 * Rule and sort pairs, most useful first (each won at least once in 60 mixed
 * test jobs, the first one most often). Later pairs are dropped when the work
 * budget runs out.
 */
const SHAPE_PASSES: readonly [ShapeRule, ShapeSort][] = [
  ["lowest-bottom", "ink"],
  ["lowest-bottom", "height"],
  ["lowest-bottom", "box-area"],
  ["lowest-top", "box-area"],
  ["lowest-top", "longest-side"],
  ["lowest-bottom", "longest-side"],
  ["lowest-top", "ink"],
  ["lowest-top", "height"],
];

/**
 * Work budget in column checks (about 1 second on a mid-range laptop). The
 * first pass always runs; another runs only while the projected total stays
 * within the budget. Counting checks, not time, keeps results deterministic.
 */
export const SHAPE_WORK_BUDGET = 12_000_000;

interface ShapePlacement {
  inst: ShapeInstance;
  orientation: Orientation;
  col: number; // grid column of the design's first mask column
  row: number; // grid row of the design's first mask row
}

interface ShapeCoreResult {
  placements: ShapePlacement[];
  bottomMm: number; // largest design bottom edge, usable-area coordinates
  complete: boolean;
  checks: number; // column checks used
}

function shapeSortKey(inst: ShapeInstance, sort: ShapeSort) {
  switch (sort) {
    case "ink":
      return inst.opaqueCells;
    case "height":
      return inst.allowRotation ? Math.min(inst.widthMm, inst.heightMm) : inst.heightMm;
    case "box-area":
      return inst.widthMm * inst.heightMm;
    case "longest-side":
      return Math.max(inst.widthMm, inst.heightMm);
  }
}

function sortShapeInstances(instances: ShapeInstance[], sort: ShapeSort) {
  return instances
    .map((inst) => ({ inst, key: shapeSortKey(inst, sort), side: Math.max(inst.widthMm, inst.heightMm) }))
    .sort((a, b) => b.key - a.key || b.side - a.side || a.inst.index - b.inst.index)
    .map((entry) => entry.inst);
}

/**
 * Lowest grid row, from `startRow`, at which every span is free with the
 * design's first column at `col`, or −1 when the row would exceed `limitRow`
 * (a pruning bound). The row only moves down, and each move is to the first
 * row where one column fits, so the loop finds the lowest row that fits all.
 */
function lowestRow(
  grid: ColumnOccupancy,
  spans: [number, number, number][],
  col: number,
  startRow: number,
  limitRow: number,
) {
  let row = startRow;
  let settled = false;
  while (!settled) {
    settled = true;
    for (const [offset, top, end] of spans) {
      const c = col + offset;
      if (c < 0 || c >= grid.columns) continue; // outside the film: nothing is there
      const want = row + top;
      const got = grid.nextFree(c, want, end - top);
      if (got !== want) {
        row = got - top;
        if (row > limitRow) return -1;
        settled = false;
      }
    }
  }
  return row;
}

function packShapesOnce(
  instances: ShapeInstance[],
  usableWidth: number,
  cellMm: number,
  rule: ShapeRule,
  sort: ShapeSort,
): ShapeCoreResult {
  const k = cellMm;
  const grid = new ColumnOccupancy(Math.ceil(usableWidth / k));
  const placements: ShapePlacement[] = [];
  let bottomMm = 0;
  let complete = true;

  for (const inst of sortShapeInstances(instances, sort)) {
    let best: { o: Orientation; col: number; row: number; a: number; b: number } | null = null;
    for (const o of inst.orientations) {
      const maxCol = Math.floor((usableWidth - o.widthMm) / k);
      for (let col = 0; col <= maxCol; col += 1) {
        // Prune: a row past this bound cannot beat the best so far (ties go to the earlier column).
        let limitRow = Number.MAX_SAFE_INTEGER;
        if (best !== null) {
          limitRow = rule === "lowest-bottom" ? Math.floor((best.a - o.heightMm) / k) : best.a / k;
          if (limitRow < 0) continue;
        }
        // Cheap bound from a few spans first, then the exact row from all spans.
        const bound = lowestRow(grid, o.keySpans, col, 0, limitRow);
        if (bound < 0) continue;
        const row = lowestRow(grid, o.spans, col, bound, limitRow);
        if (row < 0) continue;
        const top = row * k;
        const a = rule === "lowest-bottom" ? top + o.heightMm : top;
        const b = rule === "lowest-bottom" ? top : top + o.heightMm;
        // Deterministic ties: score, then second score, then further left, then unrotated first (orientation order).
        if (best === null || a < best.a || (a === best.a && (b < best.b || (b === best.b && col < best.col)))) {
          best = { o, col, row, a, b };
        }
      }
    }
    if (best === null) {
      // Cannot happen for designs that fit the width (an open strip always has room), but stay safe.
      complete = false;
      continue;
    }
    for (let c = 0; c < best.o.cols; c += 1) {
      const runs = best.o.runs[c];
      for (let i = 0; i < runs.length; i += 2) grid.add(best.col + c, best.row + runs[i], best.row + runs[i + 1]);
    }
    placements.push({ inst, orientation: best.o, col: best.col, row: best.row });
    bottomMm = Math.max(bottomMm, best.row * k + best.o.heightMm);
  }
  return { placements, bottomMm, complete, checks: grid.checks };
}

/** Checks the strip input, the cell size and every mask. Returns the usable width. */
function validateShapeInput(input: ShapePackInput) {
  const usableWidth = validateStripInput(input);
  const k = input.cellMm;
  if (typeof k !== "number" || !Number.isSafeInteger(k) || k < 1 || k > SHAPE_MAX_CELL_MM) {
    throw new StripPackError(`Cell size must be a whole number from 1 to ${SHAPE_MAX_CELL_MM}.`);
  }
  for (const item of input.items) validateMask(item, k);
  return usableWidth;
}

/** Validates the input, then expands the designs that fit into shape instances. */
function prepareShapeInstances(input: ShapePackInput) {
  const usableWidth = validateShapeInput(input);
  const k = input.cellMm;

  const d = Math.ceil(input.spacingMm / k);
  const fitting = input.items.filter((item) => fitsWidth(item, usableWidth));
  const byId = new Map<string, Omit<ShapeInstance, keyof PackInstance>>();
  for (const item of fitting) {
    if (item.quantity === 0) continue;
    const mask = item.mask ?? solidMask(item.widthMm, item.heightMm, k);
    const orientations: Orientation[] = [];
    if (item.widthMm <= usableWidth) orientations.push(prepareOrientation(mask, item.widthMm, item.heightMm, false, d));
    // Square boxes are turned too: an uneven shape can still nest better on its side.
    if (item.allowRotation && item.heightMm <= usableWidth) {
      const turned = rotateMaskClockwise(mask, item.widthMm, item.heightMm);
      orientations.push(prepareOrientation(turned, item.heightMm, item.widthMm, true, d));
    }
    const { area, cells } = inkArea(mask, item.widthMm, item.heightMm);
    byId.set(item.id, { orientations, opaqueCells: cells, inkAreaMm2: area });
  }
  const instances: ShapeInstance[] = expandInstances(fitting).map((inst) => ({
    ...inst,
    ...(byId.get(inst.itemId) as Omit<ShapeInstance, keyof PackInstance>),
  }));
  return { usableWidth, instances, unplaced: tooWideIds(input.items, usableWidth) };
}

/** Area of opaque cells for each design id (solid designs count their full box). */
function inkAreaById(input: ShapePackInput): Map<string, number> {
  const out = new Map<string, number>();
  for (const item of input.items) {
    out.set(item.id, item.mask ? inkArea(item.mask, item.widthMm, item.heightMm).area : item.widthMm * item.heightMm);
  }
  return out;
}

function finishResult(
  input: ShapePackInput,
  placements: StripPlacement[],
  unplaced: string[],
  inkById: Map<string, number>,
): StripPackResult {
  const e = input.edgeMarginMm;
  placements.sort(
    (a, b) => a.yMm - b.yMm || a.xMm - b.xMm || (a.itemId < b.itemId ? -1 : a.itemId > b.itemId ? 1 : 0) || a.instance - b.instance,
  );
  const lengthMm = placements.length === 0 ? 0 : Math.max(...placements.map((p) => p.yMm + p.heightMm)) + e;
  const usedAreaMm2 = placements.reduce((sum, p) => sum + (inkById.get(p.itemId) ?? 0), 0);
  const filmArea = input.filmWidthMm * lengthMm;
  const wastePercent = filmArea === 0 ? 0 : Math.round(((filmArea - usedAreaMm2) / filmArea) * 100 * 100) / 100;
  return { filmWidthMm: input.filmWidthMm, lengthMm, placements, usedAreaMm2, wastePercent, unplaced };
}

/**
 * Packs designs by their opaque shape onto a strip of fixed width and variable
 * length, and returns an efficient layout in the same shape as `packStrip`.
 *
 * Differences from `packStrip`: placement boxes may overlap where designs are
 * transparent, and `usedAreaMm2` counts opaque mask cells (clipped to each
 * design box) rather than whole boxes, so `wastePercent` is film not covered
 * by opaque cells. Mask cells are coarse, so this slightly overstates ink.
 */
export function packStripShapes(input: ShapePackInput): StripPackResult {
  const { usableWidth, instances, unplaced } = prepareShapeInstances(input);
  const k = input.cellMm;
  const e = input.edgeMarginMm;

  let best: ShapeCoreResult | null = null;
  let used = 0;
  let largestPass = 0;
  for (const [rule, sort] of SHAPE_PASSES) {
    if (best !== null && used + largestPass > SHAPE_WORK_BUDGET) break;
    const candidate = packShapesOnce(instances, usableWidth, k, rule, sort);
    used += candidate.checks;
    largestPass = Math.max(largestPass, candidate.checks);
    if (
      best === null ||
      (candidate.complete && !best.complete) ||
      (candidate.complete === best.complete && candidate.bottomMm < best.bottomMm)
    ) {
      best = candidate;
    }
  }

  const placements: StripPlacement[] = (best?.placements ?? []).map((p) => ({
    itemId: p.inst.itemId,
    instance: p.inst.instance,
    xMm: e + p.col * k,
    yMm: e + p.row * k,
    widthMm: p.orientation.widthMm,
    heightMm: p.orientation.heightMm,
    rotated: p.orientation.rotated,
  }));
  return finishResult(input, placements, unplaced, inkAreaById(input));
}

export interface StripPackComparison {
  /** The result to use: the shorter one, and the rectangle layout on a tie. */
  chosen: "rectangles" | "shapes";
  result: StripPackResult;
  rectangles: StripPackResult;
  shapes: StripPackResult | null;
  /** Why the shape packer was not run, when it was skipped. */
  shapesSkipped: string | null;
}

/** Reason the shape packer should be skipped for this input, or null to run it. */
export function shapePackLimitReason(input: ShapePackInput): string | null {
  const instances = input.items.reduce((sum, item) => sum + item.quantity, 0);
  if (instances > SHAPE_MAX_INSTANCES) {
    return `More than ${SHAPE_MAX_INSTANCES} design copies, so the rectangle layout is used.`;
  }
  const k = input.cellMm;
  if (Math.ceil((input.filmWidthMm - 2 * input.edgeMarginMm) / k) > SHAPE_MAX_GRID_COLUMNS) {
    return `The film is more than ${SHAPE_MAX_GRID_COLUMNS} cells wide, so the rectangle layout is used.`;
  }
  const d = Math.ceil(input.spacingMm / k);
  for (const item of input.items) {
    if (item.quantity === 0) continue;
    const cells = (Math.ceil(item.widthMm / k) + 2 * d) * (Math.ceil(item.heightMm / k) + 2 * d);
    if (cells > SHAPE_MAX_MASK_CELLS) {
      return `Design "${item.id}" has more than ${SHAPE_MAX_MASK_CELLS} mask cells, so the rectangle layout is used.`;
    }
  }
  return null;
}

/**
 * Runs the rectangle packer and, within the size limits, the shape packer, and
 * returns both. The chosen result is never longer than the rectangle layout.
 * Both results report `usedAreaMm2` as opaque cell area, so they compare fairly.
 */
export function compareStripPackers(input: ShapePackInput): StripPackComparison {
  // Validate masks first so bad input fails the same way in both modes.
  validateShapeInput(input);
  const inkById = inkAreaById(input);
  const plain = packStrip(input);
  // Same placements and length as packStrip; only the used area is recounted from the masks.
  const rectangles = finishResult(input, plain.placements.slice(), plain.unplaced, inkById);

  const shapesSkipped = shapePackLimitReason(input);
  const shapes = shapesSkipped === null ? packStripShapes(input) : null;
  const useShapes =
    shapes !== null &&
    shapes.lengthMm < rectangles.lengthMm &&
    shapes.placements.length === rectangles.placements.length;
  return {
    chosen: useShapes ? "shapes" : "rectangles",
    result: useShapes ? shapes : rectangles,
    rectangles,
    shapes,
    shapesSkipped,
  };
}

/** Shape-aware efficient layout that is never longer than `packStrip`'s. */
export function packStripBest(input: ShapePackInput): StripPackResult {
  return compareStripPackers(input).result;
}

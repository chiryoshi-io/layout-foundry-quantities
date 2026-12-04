// Cut lines for sticker sheets (print-and-cut stickers and UV DTF stickers): one closed path around
// each placed design, a set margin outside its ink. Pure functions over the small opacity map each
// design keeps after import (shape-mask.ts), so they run in Node tests, in the workers and in the
// storefront element's worker. Nothing here touches the network or the DOM.
//
// Method, for one design at its printed size:
// 1. On a fine grid of sample points, measure the exact distance to the design's ink (the opaque
//    squares of its opacity map), negative inside the ink.
// 2. The sticker is every point within the margin of the ink. Gaps it closes in (the middle of an
//    "O", a pocket with a narrow mouth) are filled: a sticker is cut around its outer outline only.
// 3. Trace that outline with marching squares, interpolating along each grid edge.
// 4. When parts of the design lie more than twice the margin apart, the outline would come in
//    several pieces. Each placed design must be one sticker, so it is then cut around the convex
//    hull of its ink, offset by the margin.
// 5. Simplify with Douglas–Peucker. The outline is traced the simplifying tolerance further out
//    than the margin, so the simplified path never comes closer to the ink than the margin.
//
// The packer is given the same filled shape (`packingMap`), so no design is ever placed inside
// another sticker's filled gap or hull.
//
// Geometry is in millimetres (floating point). The margin is whole tenths of a millimetre at the
// boundary (cut-rules.ts). Rotation and position follow geometry.ts, the mapping both exports use.

import type { StripPackResult, StripPlacement } from "./contract";
import { parseCutMargin, type CutPath } from "./cut-rules";
import { visibleToSheetMm } from "./geometry";
import type { OpacityMap } from "./shape-mask";

export * from "./cut-rules";

export interface CutPoint {
  x: number;
  y: number;
}

export interface CutOutline {
  /**
   * Closed path in the design's own millimetres, before any turning: (0, 0) is the top-left corner
   * of the design's visible box and (widthMm, heightMm) its bottom-right. Points outside that box
   * are the margin.
   */
  points: CutPoint[];
  /** "outline" follows the ink; "hull" means parts were too far apart, so the cut wraps them all. */
  shape: "outline" | "hull";
  /** The ink with every gap the sticker closes filled in (or the whole hull), for the packer. */
  packingMap: OpacityMap;
  /** Simplifying tolerance used, in millimetres. */
  toleranceMm: number;
}

/** Most points in one cut path after simplifying. */
export const CUT_MAX_POINTS = 400;
/** Simplifying tolerances tried in turn until a path has at most CUT_MAX_POINTS points, in mm. */
const TOLERANCES_MM = [0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1];
/**
 * Traced this much further out than the margin plus the tolerance, in mm, to cover the small error
 * of interpolating along grid edges.
 */
const TRACE_ALLOWANCE_MM = 0.02;
/**
 * Grid of sample points: one per opacity map cell, within these bounds, in mm. The distance at each
 * sample is exact, so a finer grid only adds points that simplifying removes again.
 */
const MIN_CELL_MM = 0.1;
const MAX_CELL_MM = 0.5;
const MAX_SAMPLES = 1_000_000;
/** Largest angle between the radii of two neighbouring points on a rounded corner (sagitta 0.02 mm). */
const ARC_SAGITTA_MM = 0.02;

// ---------------------------------------------------------------------------
// Distance field
// ---------------------------------------------------------------------------

interface Grid {
  nx: number;
  ny: number;
  x0: number; // design mm of sample column 0
  y0: number; // design mm of sample row 0
  cell: number; // mm between samples
}

interface Cells {
  cols: number;
  rows: number;
  set: Uint8Array; // rows × cols, 1 = filled
  originX: number; // design mm of the left edge of column 0
  originY: number; // design mm of the top edge of row 0
  px: number; // mm across one cell
  py: number; // mm down one cell
}

/**
 * Exact distance, in mm, from every sample point to the union of the filled cells (0 inside them),
 * computed in two separable passes. Pass 1 finds, for each cell column, the vertical distance from
 * each sample row to the nearest filled cell in that column. Pass 2 takes the lower envelope of
 * parabolas placed at the column boundaries (Felzenszwalb and Huttenlocher's distance transform),
 * which is exact for axis-aligned cells.
 */
function distanceToCells(cells: Cells, grid: Grid): Float32Array {
  const { cols, rows, set, originX, originY, px, py } = cells;
  const { nx, ny, x0, y0, cell } = grid;
  // Pass 1: squared vertical distance, row s of the grid by column c of the cells.
  const vertical = new Float32Array(ny * cols).fill(Infinity);
  const runStart: number[] = [];
  const runEnd: number[] = [];
  for (let c = 0; c < cols; c += 1) {
    runStart.length = 0;
    runEnd.length = 0;
    for (let r = 0; r < rows; r += 1) {
      if (set[r * cols + c] === 0) continue;
      if (runEnd.length > 0 && runEnd[runEnd.length - 1] === r) runEnd[runEnd.length - 1] = r + 1;
      else {
        runStart.push(r);
        runEnd.push(r + 1);
      }
    }
    if (runStart.length === 0) continue;
    let k = 0;
    for (let s = 0; s < ny; s += 1) {
      const y = y0 + s * cell;
      while (k + 1 < runStart.length && originY + runStart[k + 1] * py <= y) k += 1;
      let best = Infinity;
      for (let j = k; j <= Math.min(k + 1, runStart.length - 1); j += 1) {
        const d = Math.max(0, originY + runStart[j] * py - y, y - (originY + runEnd[j] * py));
        if (d < best) best = d;
      }
      vertical[s * cols + c] = best * best;
    }
  }

  // Pass 2: per sample row, the lower envelope of the column-boundary parabolas.
  const out = new Float32Array(nx * ny);
  const siteX = new Float64Array(cols + 1);
  const siteCost = new Float64Array(cols + 1);
  const bound = new Float64Array(cols + 2);
  for (let s = 0; s < ny; s += 1) {
    const row = s * cols;
    let k = -1;
    for (let b = 0; b <= cols; b += 1) {
      const left = b > 0 ? vertical[row + b - 1] : Infinity;
      const right = b < cols ? vertical[row + b] : Infinity;
      const cost = left < right ? left : right;
      if (cost === Infinity) continue;
      const q = originX + b * px;
      let meet = -Infinity;
      while (k >= 0) {
        meet = (cost + q * q - (siteCost[k] + siteX[k] * siteX[k])) / (2 * (q - siteX[k]));
        if (meet <= bound[k]) k -= 1;
        else break;
      }
      k += 1;
      siteX[k] = q;
      siteCost[k] = cost;
      bound[k] = k === 0 ? -Infinity : meet;
      bound[k + 1] = Infinity;
    }
    const base = s * nx;
    let j = 0;
    for (let i = 0; i < nx; i += 1) {
      const x = x0 + i * cell;
      let d2 = Infinity;
      if (k >= 0) {
        while (bound[j + 1] < x) j += 1;
        const dx = x - siteX[j];
        d2 = dx * dx + siteCost[j];
      }
      // Inside a cell column only the vertical distance counts.
      const c = Math.floor((x - originX) / px);
      if (c >= 0 && c < cols) {
        const inside = vertical[row + c];
        if (inside < d2) d2 = inside;
      }
      out[base + i] = Math.sqrt(d2);
    }
  }
  return out;
}

/**
 * Signed distance to the ink in mm: positive outside, negative inside, on a padded sample grid.
 * The distance inside the ink matters only where a traced edge can end inside it: when the lowest
 * level traced (`minLevel`) is within about one sample of the ink. Otherwise inside samples stay 0.
 */
function signedField(map: OpacityMap, widthMm: number, heightMm: number, padMm: number, minLevel: number): { values: Float32Array; grid: Grid } {
  const px = widthMm / map.width;
  const py = heightMm / map.height;
  let cell = Math.min(MAX_CELL_MM, Math.max(MIN_CELL_MM, Math.min(px, py)));
  const size = (g: number) => ({ nx: Math.ceil((widthMm + 2 * padMm) / g) + 1, ny: Math.ceil((heightMm + 2 * padMm) / g) + 1 });
  while (size(cell).nx * size(cell).ny > MAX_SAMPLES) cell *= 1.25;
  const grid: Grid = { ...size(cell), x0: -padMm, y0: -padMm, cell };

  const outside = distanceToCells({ cols: map.width, rows: map.height, set: map.opaque, originX: 0, originY: 0, px, py }, grid);
  if (minLevel > 1.5 * cell) return { values: outside, grid };
  // Distance to the nearest point without ink: the transparent cells and everything beyond the box,
  // given here as a one-cell frame around it.
  const cols = map.width + 2;
  const rows = map.height + 2;
  const clear = new Uint8Array(cols * rows).fill(1);
  for (let r = 0; r < map.height; r += 1) {
    for (let c = 0; c < map.width; c += 1) clear[(r + 1) * cols + c + 1] = map.opaque[r * map.width + c] ? 0 : 1;
  }
  const inside = distanceToCells({ cols, rows, set: clear, originX: -px, originY: -py, px, py }, grid);
  for (let i = 0; i < outside.length; i += 1) if (outside[i] === 0) outside[i] = -inside[i];
  return { values: outside, grid };
}

// ---------------------------------------------------------------------------
// Outline tracing
// ---------------------------------------------------------------------------

interface Traced {
  loops: CutPoint[][];
  /** Sample points inside a gap the sticker closes in (1), for the packing map. */
  gaps: Uint8Array;
}

/**
 * Traces the boundary of { value ≤ level } with its enclosed gaps filled. Returns one loop per
 * separate piece. The outside is flooded from the grid's border with 4-connected steps; the
 * marching squares saddle rule joins the two inside corners, which is the same connectivity.
 */
function traceAtLevel(values: Float32Array, grid: Grid, level: number): Traced {
  const { nx, ny, x0, y0, cell } = grid;
  const n = nx * ny;
  // 1 = outside the sticker, reached from the border.
  const reached = new Uint8Array(n);
  const stack = new Int32Array(n);
  let top = 0;
  // Every border sample is outside: the grid is padded by more than the level.
  for (let i = 0; i < n; i += 1) {
    const x = i % nx;
    if (i < nx || i >= n - nx || x === 0 || x === nx - 1) {
      reached[i] = 1;
      stack[top++] = i;
    }
  }
  while (top > 0) {
    const i = stack[--top];
    const x = i % nx;
    let k = i - 1;
    if (x > 0 && reached[k] === 0 && values[k] > level) {
      reached[k] = 1;
      stack[top++] = k;
    }
    k = i + 1;
    if (x < nx - 1 && reached[k] === 0 && values[k] > level) {
      reached[k] = 1;
      stack[top++] = k;
    }
    k = i - nx;
    if (k >= 0 && reached[k] === 0 && values[k] > level) {
      reached[k] = 1;
      stack[top++] = k;
    }
    k = i + nx;
    if (k < n && reached[k] === 0 && values[k] > level) {
      reached[k] = 1;
      stack[top++] = k;
    }
  }
  const gaps = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) if (reached[i] === 0 && values[i] > level) gaps[i] = 1;

  // Edge ids: 2 × sample index for the edge to the right of a sample, + 1 for the edge below it.
  const first = new Map<number, number>();
  const second = new Map<number, number>();
  const add = (from: number, to: number) => {
    if (first.has(from)) second.set(from, to);
    else first.set(from, to);
  };
  const link = (a: number, b: number) => {
    add(a, b);
    add(b, a);
  };
  for (let j = 0; j < ny - 1; j += 1) {
    for (let i = 0; i < nx - 1; i += 1) {
      const tl = j * nx + i;
      const code =
        (reached[tl] === 0 ? 1 : 0) |
        (reached[tl + 1] === 0 ? 2 : 0) |
        (reached[tl + nx + 1] === 0 ? 4 : 0) |
        (reached[tl + nx] === 0 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const topEdge = 2 * tl;
      const leftEdge = 2 * tl + 1;
      const bottomEdge = 2 * (tl + nx);
      const rightEdge = 2 * (tl + 1) + 1;
      switch (code) {
        case 1: case 14: link(topEdge, leftEdge); break;
        case 2: case 13: link(topEdge, rightEdge); break;
        case 4: case 11: link(rightEdge, bottomEdge); break;
        case 8: case 7: link(bottomEdge, leftEdge); break;
        case 3: case 12: link(leftEdge, rightEdge); break;
        case 6: case 9: link(topEdge, bottomEdge); break;
        // Saddles: the two inside corners join, so each outside corner is cut off on its own.
        case 5: link(topEdge, rightEdge); link(bottomEdge, leftEdge); break;
        case 10: link(topEdge, leftEdge); link(rightEdge, bottomEdge); break;
      }
    }
  }

  const point = (edge: number): CutPoint => {
    const a = edge >> 1;
    const b = edge & 1 ? a + nx : a + 1;
    const t = (level - values[a]) / (values[b] - values[a]);
    const ax = a % nx;
    const ay = (a - ax) / nx;
    return edge & 1 ? { x: x0 + ax * cell, y: y0 + (ay + t) * cell } : { x: x0 + (ax + t) * cell, y: y0 + ay * cell };
  };
  const loops: CutPoint[][] = [];
  const visited = new Set<number>();
  for (const start of first.keys()) {
    if (visited.has(start)) continue;
    const loop: CutPoint[] = [];
    let previous = -1;
    let current = start;
    while (!visited.has(current)) {
      visited.add(current);
      loop.push(point(current));
      const a = first.get(current) as number;
      const next = a !== previous ? a : (second.get(current) as number);
      previous = current;
      current = next;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return { loops, gaps };
}

// ---------------------------------------------------------------------------
// Simplifying, hull and offset
// ---------------------------------------------------------------------------

function signedArea(points: CutPoint[]): number {
  let area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) area += points[j].x * points[i].y - points[i].x * points[j].y;
  return area / 2;
}

/** Douglas–Peucker on an open chain, keeping both ends. Iterative, so long chains cannot overflow the stack. */
function simplifyChain(points: CutPoint[], tolerance: number): CutPoint[] {
  if (points.length <= 2) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [from, to] = stack.pop() as [number, number];
    const a = points[from];
    const b = points[to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    let worst = -1;
    let worstDistance = tolerance;
    for (let i = from + 1; i < to; i += 1) {
      const p = points[i];
      const distance = length === 0 ? Math.hypot(p.x - a.x, p.y - a.y) : Math.abs(dy * (p.x - a.x) - dx * (p.y - a.y)) / length;
      if (distance > worstDistance) {
        worst = i;
        worstDistance = distance;
      }
    }
    if (worst >= 0) {
      keep[worst] = 1;
      stack.push([from, worst], [worst, to]);
    }
  }
  return points.filter((_, i) => keep[i] === 1);
}

/** Simplifies a closed ring: split at the leftmost point and the point farthest from it. */
function simplifyRing(points: CutPoint[], tolerance: number): CutPoint[] {
  let start = 0;
  for (let i = 1; i < points.length; i += 1) {
    if (points[i].x < points[start].x || (points[i].x === points[start].x && points[i].y < points[start].y)) start = i;
  }
  const ring = [...points.slice(start), ...points.slice(0, start)];
  let far = 0;
  let farDistance = -1;
  for (let i = 1; i < ring.length; i += 1) {
    const distance = Math.hypot(ring[i].x - ring[0].x, ring[i].y - ring[0].y);
    if (distance > farDistance) {
      far = i;
      farDistance = distance;
    }
  }
  const one = simplifyChain(ring.slice(0, far + 1), tolerance);
  const two = simplifyChain([...ring.slice(far), ring[0]], tolerance);
  return [...one, ...two.slice(1, -1)];
}

const cross = (o: CutPoint, a: CutPoint, b: CutPoint) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** Convex hull (monotone chain), with collinear points removed. Positive signed area. */
function convexHull(points: CutPoint[]): CutPoint[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length <= 2) return sorted;
  const lower: CutPoint[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: CutPoint[] = [];
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** The convex polygon grown by `distance`: each edge moved out, each corner rounded. */
function offsetConvex(hull: CutPoint[], distance: number): CutPoint[] {
  const n = hull.length;
  const step = 2 * Math.acos(Math.max(-1, 1 - ARC_SAGITTA_MM / distance));
  const out: CutPoint[] = [];
  // With positive signed area (x right, y down), the outward normal of edge (dx, dy) is (dy, -dx).
  const normalAngle = (a: CutPoint, b: CutPoint) => Math.atan2(-(b.x - a.x), b.y - a.y);
  for (let i = 0; i < n; i += 1) {
    const before = hull[(i + n - 1) % n];
    const at = hull[i];
    const after = hull[(i + 1) % n];
    const from = normalAngle(before, at);
    let turn = normalAngle(at, after) - from;
    while (turn < 0) turn += 2 * Math.PI;
    while (turn >= 2 * Math.PI) turn -= 2 * Math.PI;
    const steps = Math.max(1, Math.ceil(turn / step));
    for (let s = 0; s <= steps; s += 1) {
      const angle = from + (turn * s) / steps;
      out.push({ x: at.x + distance * Math.cos(angle), y: at.y + distance * Math.sin(angle) });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Packing map
// ---------------------------------------------------------------------------

function copyMap(map: OpacityMap): OpacityMap {
  return { width: map.width, height: map.height, opaque: map.opaque.slice() };
}

/** Ink plus every map cell holding a sample point inside a filled gap. */
function mapWithGaps(map: OpacityMap, widthMm: number, heightMm: number, gaps: Uint8Array, grid: Grid): OpacityMap {
  const out = copyMap(map);
  const px = widthMm / map.width;
  const py = heightMm / map.height;
  for (let i = 0; i < gaps.length; i += 1) {
    if (gaps[i] === 0) continue;
    const c = Math.floor((grid.x0 + (i % grid.nx) * grid.cell) / px);
    const r = Math.floor((grid.y0 + Math.floor(i / grid.nx) * grid.cell) / py);
    if (c >= 0 && c < map.width && r >= 0 && r < map.height) out.opaque[r * map.width + c] = 1;
  }
  return out;
}

/** Ink plus every map cell the convex polygon touches. */
function mapWithHull(map: OpacityMap, widthMm: number, heightMm: number, hull: CutPoint[]): OpacityMap {
  const out = copyMap(map);
  const px = widthMm / map.width;
  const py = heightMm / map.height;
  for (let r = 0; r < map.height; r += 1) {
    const top = r * py;
    const bottom = (r + 1) * py;
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < hull.length; i += 1) {
      const a = hull[i];
      const b = hull[(i + 1) % hull.length];
      if (a.y >= top && a.y <= bottom) {
        low = Math.min(low, a.x);
        high = Math.max(high, a.x);
      }
      for (const y of [top, bottom]) {
        if ((a.y - y) * (b.y - y) < 0) {
          const x = a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
          low = Math.min(low, x);
          high = Math.max(high, x);
        }
      }
    }
    if (low > high) continue;
    const first = Math.max(0, Math.floor(low / px));
    const last = Math.min(map.width - 1, Math.ceil(high / px) - 1);
    for (let c = first; c <= last; c += 1) out.opaque[r * map.width + c] = 1;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Public functions
// ---------------------------------------------------------------------------

function inkCorners(map: OpacityMap, widthMm: number, heightMm: number): CutPoint[] {
  const px = widthMm / map.width;
  const py = heightMm / map.height;
  const points: CutPoint[] = [];
  for (let r = 0; r < map.height; r += 1) {
    let left = -1;
    let right = -1;
    for (let c = 0; c < map.width; c += 1) {
      if (map.opaque[r * map.width + c] === 0) continue;
      if (left < 0) left = c;
      right = c;
    }
    if (left < 0) continue;
    points.push({ x: left * px, y: r * py }, { x: left * px, y: (r + 1) * py }, { x: (right + 1) * px, y: r * py }, { x: (right + 1) * px, y: (r + 1) * py });
  }
  return points;
}

function hullOutline(map: OpacityMap, widthMm: number, heightMm: number, margin: number): CutOutline {
  const hull = convexHull(inkCorners(map, widthMm, heightMm));
  const packingMap = mapWithHull(map, widthMm, heightMm, hull);
  let points: CutPoint[] = hull;
  let toleranceMm = TOLERANCES_MM[0];
  for (const tolerance of TOLERANCES_MM) {
    toleranceMm = tolerance;
    points = simplifyRing(offsetConvex(hull, margin + tolerance + TRACE_ALLOWANCE_MM), tolerance);
    if (points.length <= CUT_MAX_POINTS) break;
  }
  return { points: orient(points), shape: "hull", packingMap, toleranceMm };
}

/** Positive signed area (clockwise on screen, where y runs down). */
function orient(points: CutPoint[]): CutPoint[] {
  return signedArea(points) < 0 ? points.slice().reverse() : points;
}

/**
 * The cut path for one design printed at widthMm × heightMm, `marginMm` outside its ink (0 to 5 mm,
 * whole tenths), in the design's own millimetres before turning. One closed path, holes ignored,
 * at most CUT_MAX_POINTS points. A fully opaque design gets a rectangle with corners rounded at the
 * margin.
 */
export function designCutOutline(map: OpacityMap, widthMm: number, heightMm: number, marginMm: number): CutOutline {
  const margin = parseCutMargin(marginMm);
  if (margin === null) throw new Error("The cut line margin must be from 0 to 5 mm.");
  if (!(widthMm > 0) || !(heightMm > 0) || !Number.isFinite(widthMm) || !Number.isFinite(heightMm)) {
    throw new Error("The design size must be above zero.");
  }
  if (map.width < 1 || map.height < 1 || map.opaque.length !== map.width * map.height) throw new Error("The opacity map does not match its size.");
  if (!map.opaque.some((value) => value !== 0)) throw new Error("The design has no ink, so there is nothing to cut around.");

  const largestTolerance = TOLERANCES_MM[TOLERANCES_MM.length - 1];
  const pad = margin + largestTolerance + TRACE_ALLOWANCE_MM + 2 * MAX_CELL_MM;
  const { values, grid } = signedField(map, widthMm, heightMm, pad, margin + TOLERANCES_MM[0] + TRACE_ALLOWANCE_MM);
  // Trace at the smallest tolerance first. When that outline needs a larger tolerance to fit in
  // CUT_MAX_POINTS, trace again that much further out, so simplifying never moves it inside the margin.
  let step = 0;
  while (step < TOLERANCES_MM.length) {
    const tolerance = TOLERANCES_MM[step];
    const traced = traceAtLevel(values, grid, margin + tolerance + TRACE_ALLOWANCE_MM);
    if (traced.loops.length !== 1) return hullOutline(map, widthMm, heightMm, margin);
    const points = simplifyRing(traced.loops[0], tolerance);
    if (points.length <= CUT_MAX_POINTS) {
      return { points: orient(points), shape: "outline", packingMap: mapWithGaps(map, widthMm, heightMm, traced.gaps, grid), toleranceMm: tolerance };
    }
    // Skip straight to the first tolerance that brings this outline under the limit.
    let next = step + 1;
    while (next < TOLERANCES_MM.length - 1 && simplifyRing(traced.loops[0], TOLERANCES_MM[next]).length > CUT_MAX_POINTS) next += 1;
    step = next;
  }
  // A long, detailed outline that will not simplify enough: cut around the hull instead.
  return hullOutline(map, widthMm, heightMm, margin);
}

/** Moves a design's cut outline onto the sheet, turned and placed exactly as the PNG and PDF exports place the design. */
export function placeCutOutline(points: CutPoint[], placement: StripPlacement): CutPoint[] {
  const designWidth = placement.rotated ? placement.heightMm : placement.widthMm;
  const designHeight = placement.rotated ? placement.widthMm : placement.heightMm;
  return points.map((point) => visibleToSheetMm(placement, point.x / designWidth, point.y / designHeight));
}

/** A one-cell map with ink everywhere: a design whose image is not on this device is cut as a rectangle. */
export const SOLID_MAP: OpacityMap = { width: 1, height: 1, opaque: new Uint8Array([1]) };

function mapKey(map: OpacityMap): string {
  // FNV-1a over the cells: a cheap fingerprint, so a changed image never reuses an old outline.
  let hash = 0x811c9dc5;
  for (let i = 0; i < map.opaque.length; i += 1) hash = Math.imul(hash ^ map.opaque[i], 0x01000193);
  return `${map.width}x${map.height}:${(hash >>> 0).toString(36)}`;
}

/** Remembers outlines by image, size and margin, so each design is traced once per size. */
export class CutOutlineCache {
  private entries = new Map<string, CutOutline>();

  constructor(private readonly limit = 600) {}

  get(map: OpacityMap, widthMm: number, heightMm: number, marginMm: number): CutOutline {
    const key = `${mapKey(map)}|${widthMm}x${heightMm}|${marginMm}`;
    let outline = this.entries.get(key);
    if (!outline) {
      outline = designCutOutline(map, widthMm, heightMm, marginMm);
      if (this.entries.size >= this.limit) this.entries.clear();
      this.entries.set(key, outline);
    }
    return outline;
  }

  clear() {
    this.entries.clear();
  }
}

/**
 * One cut path per placement on a sheet, in sheet millimetres and placement order. `mapFor` gives
 * each design's opacity map; a design without one is cut as a rectangle with rounded corners.
 */
export function sheetCutPaths(
  result: StripPackResult,
  mapFor: (itemId: string) => OpacityMap | undefined,
  marginMm: number,
  cache: CutOutlineCache = new CutOutlineCache(),
): CutPath[] {
  return result.placements.map((placement) => {
    const designWidth = placement.rotated ? placement.heightMm : placement.widthMm;
    const designHeight = placement.rotated ? placement.widthMm : placement.heightMm;
    const outline = cache.get(mapFor(placement.itemId) ?? SOLID_MAP, designWidth, designHeight, marginMm);
    return { itemId: placement.itemId, instance: placement.instance, points: placeCutOutline(outline.points, placement) };
  });
}

/** A number for SVG and PDF output: at most 2 decimal places, no exponent, no "-0". */
export function formatCoordinate(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return (rounded === 0 ? 0 : rounded).toFixed(2).replace(/\.?0+$/, "");
}

/**
 * The cut paths as an SVG file at the sheet's exact size: 1 unit = 1 mm, origin at the top-left of
 * the film. One <path> per sticker, a hairline in the CutContour spot colour's magenta, no fill.
 */
export function cutLinesSvg(paths: CutPath[], filmWidthMm: number, lengthMm: number): string {
  const body = paths
    .map((path) => {
      const d = path.points.map((p, i) => `${i === 0 ? "M" : "L"}${formatCoordinate(p.x)} ${formatCoordinate(p.y)}`).join("");
      return `<path d="${d}Z"/>`;
    })
    .join("\n");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${filmWidthMm}mm" height="${lengthMm}mm" viewBox="0 0 ${filmWidthMm} ${lengthMm}">\n` +
    `<title>Cut lines, ${paths.length} sticker${paths.length === 1 ? "" : "s"}</title>\n` +
    `<g id="CutContour" fill="none" stroke="#ec008c" stroke-width="0.1" stroke-linejoin="round">\n${body}\n</g>\n</svg>\n`
  );
}

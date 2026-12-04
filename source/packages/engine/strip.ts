/**
 * Strip packer for gang sheets: a fixed film width and a variable length.
 *
 * The packer runs several deterministic MaxRects placement rules with several
 * sort orders and keeps the shortest result. The result is an efficient layout,
 * not a proven minimum. All maths uses integer millimetres.
 *
 * Spacing model: each design is inflated by `spacingMm` on its right and bottom
 * edges. The packing bin is also `spacingMm` wider than the usable width, so the
 * last design in a row can touch the right edge margin. Trailing spacing is
 * removed again when the length is reported.
 */

export interface StripItemInput {
  id: string;
  widthMm: number;
  heightMm: number;
  quantity: number;
  allowRotation: boolean;
}

export interface StripPackInput {
  filmWidthMm: number;
  spacingMm: number; // gap kept between designs
  edgeMarginMm: number; // gap kept from the film edges
  items: StripItemInput[];
}

export interface StripPlacement {
  itemId: string;
  instance: number; // 0-based copy number for quantity > 1
  xMm: number;
  yMm: number;
  widthMm: number; // placed width (after rotation), excluding spacing
  heightMm: number; // placed height (after rotation), excluding spacing
  rotated: boolean;
}

export interface StripPackResult {
  filmWidthMm: number;
  lengthMm: number; // used length including the final edge margin
  placements: StripPlacement[];
  usedAreaMm2: number;
  wastePercent: number;
  unplaced: string[]; // item ids wider than the film in both orientations
}

/** Largest film width, length, spacing or design side accepted, in millimetres. */
export const STRIP_MAX_DIMENSION_MM = 1_000_000;
/** Largest number of design copies accepted in one pack. */
export const STRIP_MAX_INSTANCES = 5_000;

export class StripPackError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StripPackError";
  }
}

// ---------------------------------------------------------------------------
// Internal types. Coordinates below are "bin" coordinates: the origin is the
// top-left corner of the usable area (inside the edge margins) and every
// design is inflated by the spacing.
// ---------------------------------------------------------------------------

/** One copy of one design, ready to pack. */
export interface PackInstance {
  /** Position in the expanded instance list; used for deterministic ties. */
  index: number;
  itemId: string;
  instance: number;
  widthMm: number;
  heightMm: number;
  allowRotation: boolean;
}

/** A placement in bin coordinates with inflated size. */
export interface BinPlacement {
  inst: PackInstance;
  x: number;
  y: number;
  /** Inflated width and height (design size plus spacing). */
  w: number;
  h: number;
  rotated: boolean;
}

export interface PackGeometry {
  /** Bin width: usable width plus one spacing. */
  binWidth: number;
  /** Bin height: usable length plus one spacing, or null for an open-ended strip. */
  binHeight: number | null;
  spacingMm: number;
}

export interface CorePackResult {
  placements: BinPlacement[];
  /** Instances that did not fit (only possible with a bounded bin height). */
  leftover: PackInstance[];
  /** Largest inflated bottom edge used, in bin coordinates. */
  bottom: number;
  placedArea: number;
}

type RuleName = "best-short-side" | "bottom-left" | "contact-point" | "best-area";
type SortName = "height" | "width" | "area" | "longest-side" | "perimeter";

const RULES: readonly RuleName[] = ["bottom-left", "best-short-side", "contact-point", "best-area"];
const SORTS: readonly SortName[] = ["height", "width", "area", "longest-side", "perimeter"];

/** Contact-point scoring costs O(placed designs) per candidate, so it is skipped for large packs. */
const CONTACT_POINT_MAX_INSTANCES = 300;

// ---------------------------------------------------------------------------
// Validation and expansion
// ---------------------------------------------------------------------------

function assertInteger(value: unknown, name: string, minimum: number, maximum = STRIP_MAX_DIMENSION_MM) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new StripPackError(`${name} must be a whole number from ${minimum} to ${maximum}.`);
  }
}

/** Checks the input and returns the usable width inside the edge margins. */
export function validateStripInput(input: StripPackInput): number {
  if (!input || typeof input !== "object" || !Array.isArray(input.items)) {
    throw new StripPackError("A strip pack input with an items list is required.");
  }
  assertInteger(input.filmWidthMm, "Film width", 1);
  assertInteger(input.spacingMm, "Spacing", 0);
  assertInteger(input.edgeMarginMm, "Edge margin", 0);

  const usableWidth = input.filmWidthMm - 2 * input.edgeMarginMm;
  if (usableWidth < 1) {
    throw new StripPackError("The edge margins leave no usable film width.");
  }

  const seen = new Set<string>();
  let instances = 0;
  for (const item of input.items) {
    if (!item || typeof item.id !== "string" || item.id.length === 0) {
      throw new StripPackError("Every design needs a non-empty id.");
    }
    if (seen.has(item.id)) {
      throw new StripPackError(`Design id "${item.id}" is used more than once.`);
    }
    seen.add(item.id);
    assertInteger(item.widthMm, `Width of "${item.id}"`, 1);
    assertInteger(item.heightMm, `Height of "${item.id}"`, 1);
    assertInteger(item.quantity, `Quantity of "${item.id}"`, 0, STRIP_MAX_INSTANCES);
    if (typeof item.allowRotation !== "boolean") {
      throw new StripPackError(`Rotation setting of "${item.id}" must be true or false.`);
    }
    instances += item.quantity;
  }
  if (instances > STRIP_MAX_INSTANCES) {
    throw new StripPackError(`A pack can hold at most ${STRIP_MAX_INSTANCES} design copies.`);
  }
  return usableWidth;
}

/** True when the design fits across the usable width in at least one allowed orientation. */
export function fitsWidth(item: { widthMm: number; heightMm: number; allowRotation: boolean }, usableWidth: number) {
  return item.widthMm <= usableWidth || (item.allowRotation && item.heightMm <= usableWidth);
}

/** Expands quantities into single copies, in input order. */
export function expandInstances(items: StripItemInput[]): PackInstance[] {
  const out: PackInstance[] = [];
  for (const item of items) {
    for (let copy = 0; copy < item.quantity; copy += 1) {
      out.push({
        index: out.length,
        itemId: item.id,
        instance: copy,
        widthMm: item.widthMm,
        heightMm: item.heightMm,
        allowRotation: item.allowRotation,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Sorting
// ---------------------------------------------------------------------------

function sortKey(inst: PackInstance, sort: SortName, spacing: number): number {
  const w = inst.widthMm + spacing;
  const h = inst.heightMm + spacing;
  switch (sort) {
    case "height":
      // Rotatable designs are sorted by the side that would stand upright.
      return inst.allowRotation ? Math.min(w, h) : h;
    case "width":
      return inst.allowRotation ? Math.max(w, h) : w;
    case "area":
      return w * h;
    case "longest-side":
      return Math.max(w, h);
    case "perimeter":
      return w + h;
  }
}

function sortInstances(instances: PackInstance[], sort: SortName, spacing: number): PackInstance[] {
  return instances
    .map((inst) => ({ inst, key: sortKey(inst, sort, spacing), side: Math.max(inst.widthMm, inst.heightMm) }))
    .sort((a, b) => b.key - a.key || b.side - a.side || a.inst.index - b.inst.index)
    .map((entry) => entry.inst);
}

// ---------------------------------------------------------------------------
// MaxRects bin
// ---------------------------------------------------------------------------

/** Length of the overlap between the segments [a1, a2) and [b1, b2). */
function overlapLength(a1: number, a2: number, b1: number, b2: number) {
  return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));
}

/** Rectangle i of a flat list holds x, y, w and h at 4i to 4i + 3. */
const RECT_FIELDS = 4;

/** True when the rectangle at offset i of `a` contains the one at offset j of `b` (flat lists). */
function containsAt(a: number[], i: number, b: number[], j: number) {
  const ox = a[i];
  const oy = a[i + 1];
  const ix = b[j];
  const iy = b[j + 1];
  return ix >= ox && iy >= oy && ix + b[j + 2] <= ox + a[i + 2] && iy + b[j + 3] <= oy + a[i + 3];
}

/** Grows the list, if needed, to hold at least `rects` rectangles. */
function makeRoom(list: number[], rects: number) {
  while (list.length < rects * RECT_FIELDS) list.push(0);
}

/**
 * MaxRects bin. Free and used rectangles sit in flat number lists, not one
 * object each: a fixed-sheet comparison places over a million designs, and
 * collecting the objects cost more than using them. Every step and the order of
 * the free list are the same as the object version (reference/strip-v1.ts), so
 * layouts do not change. The lists are plain arrays: in Chromium, Float64Array
 * made the hub about 25% slower on a 60-design job (26 September 2026).
 */
class MaxRectsBin {
  /** Free rectangles, in list order. */
  free: number[] = new Array<number>(64 * RECT_FIELDS).fill(0);
  freeCount = 1;
  /** Placed rectangles, for the contact-point score. */
  used: number[] = new Array<number>(64 * RECT_FIELDS).fill(0);
  usedCount = 0;
  /** Pieces cut by one placement, before pruning. */
  private created: number[] = new Array<number>(256 * RECT_FIELDS).fill(0);

  width = 0;
  height = 0;

  /** Empties the bin for a new run, keeping its lists' memory. */
  reset(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.free[0] = 0;
    this.free[1] = 0;
    this.free[2] = width;
    this.free[3] = height;
    this.freeCount = 1;
    this.usedCount = 0;
    return this;
  }

  /** Places a rectangle and updates the free list (split, then prune contained rectangles). */
  place(x: number, y: number, w: number, h: number) {
    const right = x + w;
    const bottom = y + h;
    // Each free rectangle gives at most 4 pieces.
    makeRoom(this.created, this.freeCount * 4);
    const created = this.created;
    const free = this.free;
    let kept = 0;
    let made = 0;
    for (let i = 0; i < this.freeCount * RECT_FIELDS; i += RECT_FIELDS) {
      const fx = free[i];
      const fy = free[i + 1];
      const fw = free[i + 2];
      const fh = free[i + 3];
      if (!(x < fx + fw && right > fx && y < fy + fh && bottom > fy)) {
        // Kept rectangles move down in place and keep their order.
        const k = kept * RECT_FIELDS;
        free[k] = fx;
        free[k + 1] = fy;
        free[k + 2] = fw;
        free[k + 3] = fh;
        kept += 1;
        continue;
      }
      let c = made * RECT_FIELDS;
      if (x > fx) {
        created[c] = fx;
        created[c + 1] = fy;
        created[c + 2] = x - fx;
        created[c + 3] = fh;
        c += RECT_FIELDS;
      }
      if (right < fx + fw) {
        created[c] = right;
        created[c + 1] = fy;
        created[c + 2] = fx + fw - right;
        created[c + 3] = fh;
        c += RECT_FIELDS;
      }
      if (y > fy) {
        created[c] = fx;
        created[c + 1] = fy;
        created[c + 2] = fw;
        created[c + 3] = y - fy;
        c += RECT_FIELDS;
      }
      if (bottom < fy + fh) {
        created[c] = fx;
        created[c + 1] = bottom;
        created[c + 2] = fw;
        created[c + 3] = fy + fh - bottom;
        c += RECT_FIELDS;
      }
      made = c / RECT_FIELDS;
    }
    // Kept rectangles were already free of containment among themselves, and
    // cannot sit inside a new piece (each piece lies inside a removed rectangle).
    // So only the new pieces need checking. Survivors go after the kept ones.
    makeRoom(free, kept + made);
    const out = free;
    let count = kept;
    for (let i = 0; i < made; i += 1) {
      const pi = i * RECT_FIELDS;
      let redundant = false;
      for (let k = 0; k < kept * RECT_FIELDS; k += RECT_FIELDS) {
        if (containsAt(out, k, created, pi)) {
          redundant = true;
          break;
        }
      }
      if (!redundant) {
        for (let j = 0; j < made; j += 1) {
          if (j === i) continue;
          const pj = j * RECT_FIELDS;
          // For equal rectangles keep only the first copy.
          if (containsAt(created, pj, created, pi) && (!containsAt(created, pi, created, pj) || j < i)) {
            redundant = true;
            break;
          }
        }
      }
      if (!redundant) {
        const o = count * RECT_FIELDS;
        out[o] = created[pi];
        out[o + 1] = created[pi + 1];
        out[o + 2] = created[pi + 2];
        out[o + 3] = created[pi + 3];
        count += 1;
      }
    }
    this.freeCount = count;
    makeRoom(this.used, this.usedCount + 1);
    const used = this.used;
    const u = this.usedCount * RECT_FIELDS;
    used[u] = x;
    used[u + 1] = y;
    used[u + 2] = w;
    used[u + 3] = h;
    this.usedCount += 1;
  }

  /** Removes free rectangles too small for any design still waiting. */
  dropUnusable(minSide: number) {
    if (minSide <= 1) return;
    const free = this.free;
    let count = 0;
    for (let i = 0; i < this.freeCount * RECT_FIELDS; i += RECT_FIELDS) {
      if (free[i + 2] >= minSide && free[i + 3] >= minSide) {
        const o = count * RECT_FIELDS;
        free[o] = free[i];
        free[o + 1] = free[i + 1];
        free[o + 2] = free[i + 2];
        free[o + 3] = free[i + 3];
        count += 1;
      }
    }
    this.freeCount = count;
  }

  contactScore(x: number, y: number, w: number, h: number): number {
    let score = 0;
    if (x === 0) score += h;
    if (x + w === this.width) score += h;
    if (y === 0) score += w;
    const used = this.used;
    for (let i = 0; i < this.usedCount * RECT_FIELDS; i += RECT_FIELDS) {
      const ux = used[i];
      const uy = used[i + 1];
      const uw = used[i + 2];
      const uh = used[i + 3];
      if (ux === x + w || ux + uw === x) score += overlapLength(uy, uy + uh, y, y + h);
      if (uy === y + h || uy + uh === y) score += overlapLength(ux, ux + uw, x, x + w);
    }
    return score;
  }
}

/** One bin reused by every run. Runs never overlap (the packer is synchronous), and reuse saves making new lists each time. */
const sharedBin = new MaxRectsBin();

/**
 * Packs instances into one bin with one rule and one sort order.
 * With an open-ended strip, the bin height is a safe upper bound that can hold
 * every design stacked in a single column.
 * Returns null (stops early) once the run cannot place at least `minPlacedArea`
 * of design area, because such a run can never be chosen by packInstancesCore.
 */
function packOnce(
  ordered: PackInstance[],
  geometry: PackGeometry,
  rule: RuleName,
  minPlacedArea = 0,
): CorePackResult | null {
  const s = geometry.spacingMm;
  const bound =
    geometry.binHeight ?? ordered.reduce((sum, inst) => sum + Math.max(inst.widthMm, inst.heightMm) + s, 0) + 1;
  const bin = sharedBin.reset(geometry.binWidth, bound);

  // Suffix minimum of the smaller inflated side, used to drop useless free rectangles.
  const suffixMin = new Array<number>(ordered.length + 1).fill(Number.MAX_SAFE_INTEGER);
  for (let i = ordered.length - 1; i >= 0; i -= 1) {
    suffixMin[i] = Math.min(suffixMin[i + 1], Math.min(ordered[i].widthMm, ordered[i].heightMm) + s);
  }

  const placements: BinPlacement[] = [];
  const leftover: PackInstance[] = [];
  let bottom = 0;
  let placedArea = 0;
  // Design area not yet tried, for the early stop below.
  let untriedArea = 0;
  for (const inst of ordered) untriedArea += inst.widthMm * inst.heightMm;
  // Largest free width and height. A design that is wider or taller than both
  // limits fits no free rectangle, so the scan below can be skipped. The free
  // list only changes when a design is placed, so these stay exact until then.
  let maxFreeW = geometry.binWidth;
  let maxFreeH = bound;
  // Size of the last copy that fitted nowhere, until the next placement.
  let failedW = -1;
  let failedH = -1;
  let failedRotation = false;

  for (let i = 0; i < ordered.length; i += 1) {
    const inst = ordered[i];
    const w0 = inst.widthMm + s;
    const h0 = inst.heightMm + s;
    untriedArea -= inst.widthMm * inst.heightMm;
    const canFit =
      (w0 <= maxFreeW && h0 <= maxFreeH) || (inst.allowRotation && h0 <= maxFreeW && w0 <= maxFreeH);
    // A copy the same size as one that just failed also fails: nothing was placed since.
    const sameAsFailed =
      failedW === inst.widthMm && failedH === inst.heightMm && failedRotation === inst.allowRotation;
    if (!canFit || sameAsFailed) {
      leftover.push(inst);
      // Even if every untried design were placed, this run could not beat the
      // best run so far on placed area, so it cannot be chosen. Stop early.
      if (placedArea + untriedArea < minPlacedArea) return null;
      continue;
    }
    // Best candidate so far, kept in plain variables so the scan allocates nothing.
    let found = false;
    let bestX = 0;
    let bestY = 0;
    let bestW = 0;
    let bestH = 0;
    let bestRotated = false;
    let bestA = 0;
    let bestB = 0;

    const free = bin.free;
    for (let o = 0; o < bin.freeCount * RECT_FIELDS; o += RECT_FIELDS) {
      const fx = free[o];
      const fy = free[o + 1];
      const fw = free[o + 2];
      const fh = free[o + 3];
      for (let r = 0; r < 2; r += 1) {
        const rotated = r === 1;
        if (rotated && (!inst.allowRotation || w0 === h0)) continue;
        const w = rotated ? h0 : w0;
        const h = rotated ? w0 : h0;
        if (w > fw || h > fh) continue;
        // Scores for the rule; lower is better.
        let a: number;
        let b: number;
        switch (rule) {
          case "bottom-left":
            a = fy + h;
            b = fx;
            break;
          case "best-short-side": {
            const dw = fw - w;
            const dh = fh - h;
            a = Math.min(dw, dh);
            b = Math.max(dw, dh);
            break;
          }
          case "best-area":
            a = fw * fh - w * h;
            b = Math.min(fw - w, fh - h);
            break;
          case "contact-point":
            a = -bin.contactScore(fx, fy, w, h);
            b = fy + h;
            break;
        }
        // Deterministic ties: score, then higher up, then further left, then unrotated.
        if (
          !found ||
          a < bestA ||
          (a === bestA &&
            (b < bestB ||
              (b === bestB &&
                (fy < bestY || (fy === bestY && (fx < bestX || (fx === bestX && !rotated && bestRotated)))))))
        ) {
          found = true;
          bestX = fx;
          bestY = fy;
          bestW = w;
          bestH = h;
          bestRotated = rotated;
          bestA = a;
          bestB = b;
        }
      }
    }

    if (!found) {
      failedW = inst.widthMm;
      failedH = inst.heightMm;
      failedRotation = inst.allowRotation;
      leftover.push(inst);
      if (placedArea + untriedArea < minPlacedArea) return null;
      continue;
    }
    const rect = { x: bestX, y: bestY, w: bestW, h: bestH };
    bin.place(rect.x, rect.y, rect.w, rect.h);
    bin.dropUnusable(suffixMin[i + 1]);
    failedW = -1;
    maxFreeW = 0;
    maxFreeH = 0;
    for (let o = 0; o < bin.freeCount * RECT_FIELDS; o += RECT_FIELDS) {
      if (bin.free[o + 2] > maxFreeW) maxFreeW = bin.free[o + 2];
      if (bin.free[o + 3] > maxFreeH) maxFreeH = bin.free[o + 3];
    }
    placements.push({ inst, x: rect.x, y: rect.y, w: rect.w, h: rect.h, rotated: bestRotated });
    bottom = Math.max(bottom, rect.y + rect.h);
    placedArea += inst.widthMm * inst.heightMm;
  }

  leftover.sort((a, b) => a.index - b.index);
  return { placements, leftover, bottom, placedArea };
}

// ---------------------------------------------------------------------------
// Run cache for bounded sheets
// ---------------------------------------------------------------------------

/**
 * Packer runs shared between sheet fills, for example between printers that
 * sell the same sheet size. A sorted run is a sequence of blocks, one block per
 * stretch of equal design sizes. Once one copy in a block fails to fit, every
 * later copy of that block fails too (nothing is placed in between), and a
 * failed copy changes nothing on the sheet. So a block that places k copies
 * leaves the sheet the same for any count of k or more. The cache keeps each
 * run under its counts, with each block that ran out of room capped at the
 * copies it placed, so a later fill with more copies reuses the run. The result
 * is the same as packing again: only free rectangles too small for every design
 * still waiting can differ, and those are never chosen.
 */
export interface PackRunCache {
  roots: Map<string, RunNode>;
  /** Number of runs stored. */
  size: number;
  /** Estimated memory used by stored runs and lookup nodes, in bytes. */
  bytes: number;
}

interface RunNode {
  /** The next block, by design size. */
  next: Map<string, RunBlock>;
  /** The finished run when the sequence ends here. */
  result?: StoredRun;
}

interface RunBlock {
  /** Copies this block places before its first failed copy, or -1 when not known yet. */
  fullAt: number;
  byCount: Map<number, RunNode>;
}

interface StoredRun {
  /**
   * Placements in placement order, STORED_FIELDS numbers each: x * 2 + (1 when
   * rotated), then y. The copy and its size are not stored: a run places each
   * block's first copies in sequence order (see storeRun), so restoreRun reads
   * them from `placed` and the block's design size.
   */
  data: Int32Array;
  count: number;
  /** Copies placed from each block (always the first copies of the block). */
  placed: Int32Array;
  bottom: number;
  placedArea: number;
}

/** x * 2 + rotated (0 or 1), y. */
const STORED_FIELDS = 2;

/**
 * Memory a cache may use, estimated as 8 bytes per stored placement and
 * NODE_BYTES per lookup node. When full, new runs are packed but not kept. The hub
 * runs on phones, so this keeps the cache small. The 200-copy US test job at 108
 * printers needs about 36 MB to keep every run (26 September 2026).
 */
const RUN_CACHE_MAX_BYTES = 48_000_000;
/** Rough size of one lookup node or block entry with its Map, in bytes. */
const NODE_BYTES = 160;
/**
 * Most design sizes in a fill that uses the cache. Runs with many sizes rarely repeat,
 * and each one needs a long chain of lookup nodes, so they take the plain path.
 */
const RUN_CACHE_MAX_GROUPS = 12;

export function createPackRunCache(): PackRunCache {
  return { roots: new Map(), size: 0, bytes: 0 };
}

/** Copies of one design size next to each other in the input, in rising copy order. */
interface Group {
  first: PackInstance;
  insts: PackInstance[];
  size: string;
}

interface Block {
  size: string;
  start: number;
  count: number;
}

/** One sort order, kept as groups rather than single copies. */
interface GroupOrder {
  groups: Group[];
  blocks: Block[];
}

/**
 * Splits the input into groups of equal design size, or returns null when the
 * copies are not in rising index order (then the plain path is used).
 */
function groupsOf(instances: PackInstance[]): Group[] | null {
  const groups: Group[] = [];
  let previous = -1;
  for (const inst of instances) {
    if (inst.index <= previous) return null;
    previous = inst.index;
    const last = groups[groups.length - 1];
    if (
      last !== undefined &&
      last.first.widthMm === inst.widthMm &&
      last.first.heightMm === inst.heightMm &&
      last.first.allowRotation === inst.allowRotation
    ) {
      last.insts.push(inst);
    } else {
      groups.push({ first: inst, insts: [inst], size: `${inst.widthMm}x${inst.heightMm}${inst.allowRotation ? "r" : ""}` });
    }
  }
  return groups;
}

/**
 * The same order as sortInstances. Copies in a group share every sort key, and
 * groups hold separate rising index ranges, so sorting groups by their first
 * copy and then listing each group's copies gives the same sequence.
 */
function sortGroups(groups: Group[], sort: SortName, spacing: number): GroupOrder {
  const sorted = groups
    .map((group) => ({
      group,
      key: sortKey(group.first, sort, spacing),
      side: Math.max(group.first.widthMm, group.first.heightMm),
    }))
    .sort((a, b) => b.key - a.key || b.side - a.side || a.group.first.index - b.group.first.index)
    .map((entry) => entry.group);
  const blocks: Block[] = [];
  let start = 0;
  for (const group of sorted) {
    const last = blocks[blocks.length - 1];
    if (last !== undefined && last.size === group.size) last.count += group.insts.length;
    else blocks.push({ size: group.size, start, count: group.insts.length });
    start += group.insts.length;
  }
  return { groups: sorted, blocks };
}

const orderedCopies = (order: GroupOrder) => order.groups.flatMap((group) => group.insts);

/** The stored run for this sequence of blocks, or undefined. */
function findRun(root: RunNode | undefined, blocks: Block[]): StoredRun | undefined {
  let node = root;
  for (const block of blocks) {
    if (node === undefined) return undefined;
    const next = node.next.get(block.size);
    if (next === undefined) return undefined;
    node = next.byCount.get(next.fullAt >= 0 && block.count >= next.fullAt ? next.fullAt : block.count);
  }
  return node?.result;
}

/**
 * Records a finished run under its capped counts and returns it in stored form,
 * or null when the run is not in the order the compact form needs.
 *
 * A run tries copies in sequence order and adds each placement as it goes, so
 * placements follow the sequence. Within a block, once a copy fails every later
 * copy fails too (nothing is placed in between), so the placed copies are the
 * block's first ones. Each placement's size is the design size plus spacing,
 * turned when rotated. The loop below checks all of this, so a run that broke
 * it would never be stored in a form that restores differently.
 */
function storeRun(
  cache: PackRunCache,
  key: string,
  ordered: PackInstance[],
  blocks: Block[],
  run: CorePackResult,
  spacingMm: number,
): StoredRun | null {
  // Position in `ordered` and block of each copy, by copy index.
  let maxIndex = 0;
  for (const inst of ordered) maxIndex = Math.max(maxIndex, inst.index);
  const position = new Int32Array(maxIndex + 1);
  ordered.forEach((inst, k) => (position[inst.index] = k));
  const blockAt = new Int32Array(ordered.length);
  blocks.forEach((block, j) => blockAt.fill(j, block.start, block.start + block.count));
  const placed = new Int32Array(blocks.length);
  const count = run.placements.length;
  const data = new Int32Array(count * STORED_FIELDS);
  let previous = -1;
  for (let i = 0; i < count; i += 1) {
    const p = run.placements[i];
    const k = position[p.inst.index];
    const block = blockAt[k];
    const w0 = p.inst.widthMm + spacingMm;
    const h0 = p.inst.heightMm + spacingMm;
    if (
      p.x > 0x3fffffff ||
      p.y > 0x7fffffff ||
      k <= previous ||
      k - blocks[block].start !== placed[block] ||
      p.w !== (p.rotated ? h0 : w0) ||
      p.h !== (p.rotated ? w0 : h0)
    ) {
      return null;
    }
    previous = k;
    placed[block] += 1;
    const o = i * STORED_FIELDS;
    data[o] = p.x * 2 + (p.rotated ? 1 : 0);
    data[o + 1] = p.y;
  }
  const stored: StoredRun = { data, count, placed, bottom: run.bottom, placedArea: run.placedArea };
  if (cache.bytes >= RUN_CACHE_MAX_BYTES) return stored;

  let node: RunNode | undefined = cache.roots.get(key);
  if (node === undefined) {
    node = { next: new Map() };
    cache.roots.set(key, node);
    cache.bytes += NODE_BYTES;
  }
  for (let j = 0; j < blocks.length; j += 1) {
    const block = blocks[j];
    let next: RunBlock | undefined = node.next.get(block.size);
    if (next === undefined) {
      next = { fullAt: -1, byCount: new Map() };
      node.next.set(block.size, next);
      cache.bytes += NODE_BYTES;
    }
    // A block with a leftover copy is stored under the copies it placed.
    let count = block.count;
    if (placed[j] < block.count) {
      next.fullAt = placed[j];
      count = placed[j];
    }
    let child: RunNode | undefined = next.byCount.get(count);
    if (child === undefined) {
      child = { next: new Map() };
      next.byCount.set(count, child);
      cache.bytes += NODE_BYTES;
    }
    node = child;
  }
  if (node.result === undefined) {
    node.result = stored;
    cache.size += 1;
    cache.bytes += data.byteLength + placed.byteLength + 64;
  }
  return stored;
}

/** Rebuilds a stored run onto the copies of this order. */
function restoreRun(stored: StoredRun, order: GroupOrder, spacingMm: number): CorePackResult {
  const ordered = orderedCopies(order);
  const placements: BinPlacement[] = [];
  const d = stored.data;
  let o = 0;
  // Placements follow the sequence: each block's first `placed` copies, block by block.
  order.blocks.forEach((block, j) => {
    for (let copy = 0; copy < stored.placed[j]; copy += 1) {
      const inst = ordered[block.start + copy];
      const rotated = (d[o] & 1) === 1;
      const w0 = inst.widthMm + spacingMm;
      const h0 = inst.heightMm + spacingMm;
      placements.push({ inst, x: d[o] >> 1, y: d[o + 1], w: rotated ? h0 : w0, h: rotated ? w0 : h0, rotated });
      o += STORED_FIELDS;
    }
  });
  const leftover: PackInstance[] = [];
  order.blocks.forEach((block, j) => {
    for (let copy = stored.placed[j]; copy < block.count; copy += 1) leftover.push(ordered[block.start + copy]);
  });
  leftover.sort((a, b) => a.index - b.index);
  return { placements, leftover, bottom: stored.bottom, placedArea: stored.placedArea };
}

/**
 * packInstancesCore on a bounded sheet with a run cache. It compares the same
 * runs in the same order, reading stored runs where it can, and builds only the
 * chosen one. Runs missing from the cache are packed in full (no early stop) so
 * they can be stored: the early stop only drops runs that cannot be chosen.
 * Returns null when a run cannot be stored (see storeRun); the caller then packs
 * the fill on the plain path, which gives the same result without the cache.
 */
function packWithRuns(
  groups: Group[],
  total: number,
  geometry: PackGeometry,
  cache: PackRunCache,
): CorePackResult | null {
  // Each sort order once. Orders with the same sizes in the same sequence pack
  // alike, so a later one can never replace an earlier one and is skipped.
  const orders: GroupOrder[] = [];
  const seen = new Set<string>();
  for (const sort of SORTS) {
    const order = sortGroups(groups, sort, geometry.spacingMm);
    const signature = order.blocks.map((block) => `${block.size}*${block.count}`).join(";");
    if (seen.has(signature)) continue;
    seen.add(signature);
    orders.push(order);
  }

  let best: StoredRun | null = null;
  let bestOrder: GroupOrder | null = null;
  for (const rule of RULES) {
    if (rule === "contact-point" && total > CONTACT_POINT_MAX_INSTANCES) continue;
    const key = `${geometry.binWidth}|${geometry.binHeight}|${geometry.spacingMm}|${rule}`;
    for (const order of orders) {
      let candidate = findRun(cache.roots.get(key), order.blocks);
      if (candidate === undefined) {
        const ordered = orderedCopies(order);
        const run = packOnce(ordered, geometry, rule) as CorePackResult;
        const stored = storeRun(cache, key, ordered, order.blocks, run, geometry.spacingMm);
        // Not storable: the caller packs this fill on the plain path instead.
        if (stored === null) return null;
        candidate = stored;
      }
      // Same rule as packInstancesCore; leftover copies are the ones not placed.
      if (
        best === null ||
        candidate.placedArea > best.placedArea ||
        (candidate.placedArea === best.placedArea &&
          (candidate.count > best.count || (candidate.count === best.count && candidate.bottom < best.bottom)))
      ) {
        best = candidate;
        bestOrder = order;
      }
    }
  }
  return restoreRun(best as StoredRun, bestOrder as GroupOrder, geometry.spacingMm);
}

// ---------------------------------------------------------------------------

/**
 * Runs every rule and sort order and keeps the best result.
 * Best means: most design area placed, then fewest leftover copies, then the
 * shortest bottom edge, then the first combination tried.
 * On a bounded sheet, `runs` shares single runs between calls (see PackRunCache);
 * the result is the same with or without it.
 */
export function packInstancesCore(
  instances: PackInstance[],
  geometry: PackGeometry,
  runs?: PackRunCache,
): CorePackResult {
  if (instances.length === 0) return { placements: [], leftover: [], bottom: 0, placedArea: 0 };

  // Runs are shared only on bounded sheets: an open strip's bin depends on every copy.
  if (runs !== undefined && geometry.binHeight !== null) {
    const groups = groupsOf(instances);
    const shared = groups !== null && groups.length <= RUN_CACHE_MAX_GROUPS ? packWithRuns(groups, instances.length, geometry, runs) : null;
    if (shared !== null) return shared;
  }

  // Each sort order once. When two sort orders give the same sequence, the later
  // one packs exactly like the earlier one and can never replace it, so it is skipped.
  const orders: PackInstance[][] = [];
  for (const sort of SORTS) {
    const ordered = sortInstances(instances, sort, geometry.spacingMm);
    const same = orders.some((earlier) => earlier.every((inst, k) => inst === ordered[k]));
    if (!same) orders.push(ordered);
  }

  let best: CorePackResult | null = null;
  for (const rule of RULES) {
    if (rule === "contact-point" && instances.length > CONTACT_POINT_MAX_INSTANCES) continue;
    for (const ordered of orders) {
      const candidate = packOnce(ordered, geometry, rule, best === null ? 0 : best.placedArea);
      if (candidate === null) continue;
      if (
        best === null ||
        candidate.placedArea > best.placedArea ||
        (candidate.placedArea === best.placedArea &&
          (candidate.leftover.length < best.leftover.length ||
            (candidate.leftover.length === best.leftover.length && candidate.bottom < best.bottom)))
      ) {
        best = candidate;
      }
    }
  }
  return best as CorePackResult;
}

/** Builds the public result from bin placements. */
export function toStripResult(
  input: Pick<StripPackInput, "filmWidthMm" | "spacingMm" | "edgeMarginMm">,
  core: Pick<CorePackResult, "placements" | "bottom" | "placedArea">,
  unplaced: string[],
  fixedLengthMm?: number,
): StripPackResult {
  const s = input.spacingMm;
  const e = input.edgeMarginMm;
  const placements: StripPlacement[] = core.placements
    .map((p) => ({
      itemId: p.inst.itemId,
      instance: p.inst.instance,
      xMm: e + p.x,
      yMm: e + p.y,
      widthMm: p.w - s,
      heightMm: p.h - s,
      rotated: p.rotated,
    }))
    // Reading order: top to bottom, then left to right.
    .sort((a, b) => a.yMm - b.yMm || a.xMm - b.xMm);

  const packedLength = placements.length === 0 ? 0 : e + (core.bottom - s) + e;
  const lengthMm = fixedLengthMm ?? packedLength;
  const filmArea = input.filmWidthMm * lengthMm;
  const wastePercent = filmArea === 0 ? 0 : Math.round(((filmArea - core.placedArea) / filmArea) * 100 * 100) / 100;

  return {
    filmWidthMm: input.filmWidthMm,
    lengthMm,
    placements,
    usedAreaMm2: core.placedArea,
    wastePercent,
    unplaced,
  };
}

/** Item ids (in input order, once each) that cannot fit across the usable width. */
export function tooWideIds(items: StripItemInput[], usableWidth: number): string[] {
  return items.filter((item) => item.quantity > 0 && !fitsWidth(item, usableWidth)).map((item) => item.id);
}

/**
 * Packs designs onto a strip of fixed width and variable length and returns an
 * efficient layout. Designs that are too wide in every allowed orientation are
 * listed in `unplaced`.
 */
export function packStrip(input: StripPackInput): StripPackResult {
  const usableWidth = validateStripInput(input);
  const unplaced = tooWideIds(input.items, usableWidth);
  const instances = expandInstances(input.items.filter((item) => fitsWidth(item, usableWidth)));
  const core = packInstancesCore(instances, {
    binWidth: usableWidth + input.spacingMm,
    binHeight: null,
    spacingMm: input.spacingMm,
  });
  return toStripResult(input, core, unplaced);
}

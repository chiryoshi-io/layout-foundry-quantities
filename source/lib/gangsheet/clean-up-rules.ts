// Clean-up rules shared by the page and the workers: the choice a visitor makes for a design, its
// limits and defaults, what the worker reports back, and the words both builders show. No pixel work
// happens here (that is clean-up.ts, which only the workers load), so the page bundle stays small.

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** What a design's pixels look like before any clean-up step runs. */
export interface PixelReport {
  /** The plain colour round the edges, when the design looks like it has a plain background. */
  background: Rgb | null;
  /** Partly see-through pixels outside the anti-aliased edge band. */
  faintPixels: number;
  /** Pixels with any ink (alpha above 0). */
  visiblePixels: number;
}

/** The two choices for one design. Null means the step is off. Both are off by default. */
export interface CleanUpChoice {
  /** Background removal tolerance, in percent of the colour range (1 to 50). */
  backgroundTolerance: number | null;
  /** Faint pixels at or above this opacity, in percent (1 to 99), become solid; the rest become clear. */
  faintThreshold: number | null;
}

/** Where a design stands: what can be offered, what is applied, and what changed. */
export interface CleanUpState {
  /** The plain background found round the original's edges, or null. Background removal is offered only with one. */
  background: Rgb | null;
  /** Faint pixels and visible pixels in the design the faint step sees (after background removal when that is on). */
  faintPixels: number;
  visiblePixels: number;
  /** The choice now applied. */
  choice: CleanUpChoice;
  /** Pixels made see-through by background removal. */
  backgroundRemoved: number;
  /** Faint pixels made solid, and made clear. */
  faintSolid: number;
  faintClear: number;
  /** Why a requested step was not applied, in words, or null. */
  kept: string | null;
}

export const NO_CLEAN_UP: CleanUpChoice = { backgroundTolerance: null, faintThreshold: null };

export const BACKGROUND_TOLERANCE_DEFAULT = 10;
export const BACKGROUND_TOLERANCE_MIN = 1;
export const BACKGROUND_TOLERANCE_MAX = 50;
/** Tolerance choices on offer, in percent. */
export const BACKGROUND_TOLERANCE_OPTIONS = [5, 10, 20, 30] as const;

export const FAINT_THRESHOLD_DEFAULT = 50;
export const FAINT_THRESHOLD_MIN = 1;
export const FAINT_THRESHOLD_MAX = 99;
/** Threshold choices on offer, in percent opacity. */
export const FAINT_THRESHOLD_OPTIONS = [25, 50, 75] as const;

/** A plain background needs at least this share of the edge pixels, in percent, near one colour. */
export const PLAIN_EDGE_PERCENT = 75;
/** Faint pixels are worth a warning from this share of the visible pixels, in percent: 1 cm² of a 10 × 10 cm design. */
export const FAINT_WARNING_PERCENT = 1;
/** Width of the anti-aliased edge band left out of the faint pixel count, in pixels. */
export const EDGE_BAND_PX = 2;

const isWhole = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

/** A choice from a message or a saved layout, checked again, or null when it is not one. */
export function parseCleanUpChoice(value: unknown): CleanUpChoice | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const tolerance = record.backgroundTolerance ?? null;
  const threshold = record.faintThreshold ?? null;
  if (tolerance !== null && !isWhole(tolerance, BACKGROUND_TOLERANCE_MIN, BACKGROUND_TOLERANCE_MAX)) return null;
  if (threshold !== null && !isWhole(threshold, FAINT_THRESHOLD_MIN, FAINT_THRESHOLD_MAX)) return null;
  return { backgroundTolerance: tolerance, faintThreshold: threshold };
}

export const isCleanUpOn = (choice: CleanUpChoice): boolean => choice.backgroundTolerance !== null || choice.faintThreshold !== null;

/** Tolerance in percent → largest difference allowed in each of red, green and blue (0 to 255). */
export function toleranceLevels(percent: number): number {
  return Math.round((percent * 255) / 100);
}

/** Threshold in percent → the lowest alpha (0 to 255) made solid. 50% → 128. */
export function thresholdAlpha(percent: number): number {
  return Math.ceil((percent * 255) / 100);
}

/** The state of a design with no clean-up applied. */
export function initialCleanUp(report: PixelReport): CleanUpState {
  return {
    background: report.background,
    faintPixels: report.faintPixels,
    visiblePixels: report.visiblePixels,
    choice: NO_CLEAN_UP,
    backgroundRemoved: 0,
    faintSolid: 0,
    faintClear: 0,
    kept: null,
  };
}

// ---- words for the page (both builders use the same wording)

const count = (n: number) => n.toLocaleString("en-GB");

/** "white", "black" or "plain", for "Remove the white background". */
export function backgroundName(colour: Rgb): "white" | "black" | "plain" {
  const lowest = Math.min(colour.r, colour.g, colour.b);
  const highest = Math.max(colour.r, colour.g, colour.b);
  if (lowest >= 235) return "white";
  if (highest <= 25) return "black";
  return "plain";
}

/** Faint pixels as a whole-number share of the visible pixels. */
export function faintPercent(state: Pick<CleanUpState, "faintPixels" | "visiblePixels">): number {
  return state.visiblePixels === 0 ? 0 : Math.round((state.faintPixels * 100) / state.visiblePixels);
}

/** True when the faint pixels are enough to warn about (FAINT_WARNING_PERCENT or more). */
export function faintMatters(state: Pick<CleanUpState, "faintPixels" | "visiblePixels">): boolean {
  return state.faintPixels > 0 && state.faintPixels * 100 >= state.visiblePixels * FAINT_WARNING_PERCENT;
}

/** Whether each option is offered for a design: shown when it would help, or when it is already on. */
export function cleanUpOffers(state: CleanUpState): { background: boolean; faint: boolean } {
  return {
    background: state.background !== null,
    faint: state.choice.faintThreshold !== null || faintMatters(state),
  };
}

export function backgroundLabel(state: CleanUpState): string {
  return `Remove the ${state.background ? backgroundName(state.background) : "plain"} background`;
}

export const FAINT_LABEL = "Make faint pixels solid or clear";

/** The warning shown while faint pixels are left as they are, or null when there are too few. */
export function faintWarning(state: CleanUpState): string | null {
  if (state.choice.faintThreshold !== null || !faintMatters(state)) return null;
  return `${faintPercent(state)}% of this design is faint: ${count(state.faintPixels)} partly see-through pixels, which can print speckled or weak on DTF.`;
}

/** True when clean-up has changed any of the design's pixels. */
export function cleanUpApplied(state: CleanUpState | null): boolean {
  return Boolean(state && (state.backgroundRemoved > 0 || state.faintSolid + state.faintClear > 0));
}

/**
 * The status line under a design's clean-up options: what changed, or a reason a step was kept, or
 * (before background removal) that only background joined to the edges goes.
 */
export function cleanUpStatus(state: CleanUpState, choice: CleanUpChoice, cleaning: boolean, backgroundOffered = state.background !== null): string {
  if (cleaning) return "Cleaning up on this device.";
  const applied = cleanUpApplied(state);
  const changes = cleanUpChanges(state);
  return [
    changes.length ? `${changes.join(". ")}.` : "",
    state.kept ?? "",
    applied ? "Check the after picture before you order." : "",
    !applied && backgroundOffered && choice.backgroundTolerance === null
      ? "Only background joined to the edges goes, so the same colour inside the design stays."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Clean-up over the designs on a sheet, for the assumptions beside the result. */
export interface CleanUpTotals {
  backgroundDesigns: number;
  faintDesigns: number;
  faintPixels: number;
}

export function cleanUpTotals(states: (CleanUpState | null)[]): CleanUpTotals {
  const totals: CleanUpTotals = { backgroundDesigns: 0, faintDesigns: 0, faintPixels: 0 };
  for (const state of states) {
    if (!state) continue;
    if (state.choice.backgroundTolerance !== null && state.backgroundRemoved > 0) totals.backgroundDesigns += 1;
    const fixed = state.choice.faintThreshold === null ? 0 : state.faintSolid + state.faintClear;
    if (fixed > 0) {
      totals.faintDesigns += 1;
      totals.faintPixels += fixed;
    }
  }
  return totals;
}

/** The clean-up sentence for the assumptions, or null when no design was changed. */
export function cleanUpAssumption(totals: CleanUpTotals | null | undefined): string | null {
  if (!totals) return null;
  const designs = (n: number) => `${n} design${n === 1 ? "" : "s"}`;
  const parts = [
    totals.backgroundDesigns > 0 ? `the plain background removed from ${designs(totals.backgroundDesigns)}` : "",
    totals.faintDesigns > 0
      ? `${count(totals.faintPixels)} faint pixel${totals.faintPixels === 1 ? "" : "s"} made solid or clear in ${designs(totals.faintDesigns)}`
      : "",
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return `Clean-up on this device: ${parts.join(", and ")}. Sizes and film use are for what is left to print, and your original files are unchanged. Check each design's after picture before you order.`;
}

/** What was changed, one short line per step, for the design list and the shop's order. */
export function cleanUpChanges(state: CleanUpState): string[] {
  const lines: string[] = [];
  if (state.choice.backgroundTolerance !== null && state.background) {
    const name = backgroundName(state.background);
    lines.push(state.backgroundRemoved > 0 ? `${name === "plain" ? "Plain" : name === "white" ? "White" : "Black"} background removed` : "No background joined to the edges, so nothing was removed");
  }
  if (state.choice.faintThreshold !== null) {
    const fixed = state.faintSolid + state.faintClear;
    lines.push(fixed > 0 ? `${count(fixed)} faint pixel${fixed === 1 ? "" : "s"} made solid or clear` : "No faint pixels left to change");
  }
  return lines;
}

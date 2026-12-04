// Attribute parsing for both elements. Pure functions, so they run in Node unit tests.
// Rule from AGENTS.md: engines use integer millimetres. Every length is converted to whole mm here,
// at the input boundary, and converted back only for display (see format.ts).
// Parsing never throws: problems are collected in `errors` so the element can show them to the merchant.

import { CUT_MARGIN_MAX_MM, parseCutMargin, stickerEdgeMarginMm, stickerSpacingMm } from "../../../lib/gangsheet/cut-rules";
import { BAG_G_RANGE, DENSITY_RANGE, MAX_COATS, MAX_TIN_SIZES, SPREAD_RATE_RANGE, TIN_ML_RANGE } from "./materials";

export type DisplayUnits = "cm" | "in";
export type LengthUnit = "mm" | "cm" | "m" | "in" | "ft";

const MICROMETRES: Record<LengthUnit, number> = { mm: 1_000, cm: 10_000, m: 1_000_000, in: 25_400, ft: 304_800 };
const MAX_LENGTH_MM = 1_000_000;

export type Attributes = Record<string, string | null | undefined>;

export function parseUnits(value: string | null | undefined): DisplayUnits {
  const v = (value ?? "").trim().toLowerCase();
  return v === "in" || v === "inch" || v === "inches" || v === "imperial" ? "in" : "cm";
}

// "56", "56cm", "22 in", "5mm", "0.5". A bare number uses `defaultUnit`.
// Returns whole micrometres (exact for inches), or null when the text is not a length.
export function parseLengthMicrometres(value: string, defaultUnit: LengthUnit): number | null {
  const match = /^\s*(\d+(?:\.\d+)?|\.\d+)\s*(mm|cm|m|in|inch|inches|"|ft|feet|foot)?\s*$/i.exec(value);
  if (!match) return null;
  const raw = (match[2] ?? defaultUnit).toLowerCase();
  const unit: LengthUnit = raw === '"' || raw.startsWith("inch") ? "in" : raw === "feet" || raw === "foot" ? "ft" : (raw as LengthUnit);
  const um = Math.round(Number(match[1]) * MICROMETRES[unit]);
  return Number.isSafeInteger(um) ? um : null;
}

// Same as above, rounded to whole millimetres for the engines.
export function parseLengthMm(value: string, defaultUnit: LengthUnit): number | null {
  const um = parseLengthMicrometres(value, defaultUnit);
  return um === null ? null : Math.round(um / 1_000);
}

// "1.44", "1.44 m2", "15.5 sq ft". A bare number is m² for metric shops and ft² for imperial shops.
// Returns whole square millimetres.
export function parseAreaMm2(value: string, units: DisplayUnits): number | null {
  const match = /^\s*(\d+(?:\.\d+)?|\.\d+)\s*(m2|m²|sq ?m|ft2|ft²|sq ?ft|sqft)?\s*$/i.exec(value);
  if (!match) return null;
  const unit = match[2]?.toLowerCase().replace(/\s/g, "");
  const metric = unit ? unit.startsWith("m") || unit === "sqm" : units === "cm";
  const mm2 = Math.round(Number(match[1]) * (metric ? 1_000_000 : 92_903.04));
  return Number.isSafeInteger(mm2) && mm2 > 0 ? mm2 : null;
}

// "30x60", "30 × 60 cm", "12x24in". Returns [width, length] in whole mm.
export function parseSizeMm(value: string, defaultUnit: LengthUnit): [number, number] | null {
  const parts = value.split(/\s*[x×*]\s*/i);
  if (parts.length !== 2) return null;
  // A unit written once at the end applies to both numbers.
  const unit = /(mm|cm|m|in|ft)\s*$/i.exec(parts[1])?.[1]?.toLowerCase() as LengthUnit | undefined;
  const a = parseLengthMm(parts[0], unit ?? defaultUnit);
  const b = parseLengthMm(parts[1], defaultUnit);
  return a && b ? [a, b] : null;
}

// ---------- shared field readers ----------

class Reader {
  errors: string[] = [];
  constructor(private attrs: Attributes) {}

  text(name: string): string | null {
    const v = this.attrs[name];
    return v == null || v.trim() === "" ? null : v.trim();
  }

  length(name: string, unit: LengthUnit, fallbackMm: number, { min = 0, max = MAX_LENGTH_MM } = {}): number {
    const raw = this.text(name);
    if (raw === null) return fallbackMm;
    const mm = parseLengthMm(raw, unit);
    if (mm === null || mm < min || mm > max) {
      this.errors.push(`The ${name} setting "${raw}" is not a length between ${min} and ${max} mm.`);
      return fallbackMm;
    }
    return mm;
  }

  optionalLength(name: string, unit: LengthUnit, { min = 1, max = MAX_LENGTH_MM } = {}): number | null {
    const raw = this.text(name);
    if (raw === null) return null;
    const mm = parseLengthMm(raw, unit);
    if (mm === null || mm < min || mm > max) {
      this.errors.push(`The ${name} setting "${raw}" is not a length between ${min} and ${max} mm.`);
      return null;
    }
    return mm;
  }

  integer(name: string, fallback: number, min: number, max: number): number {
    const raw = this.text(name);
    if (raw === null) return fallback;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < min || n > max) {
      this.errors.push(`The ${name} setting "${raw}" must be a whole number from ${min} to ${max}.`);
      return fallback;
    }
    return n;
  }

  number(name: string, fallback: number, min: number, max: number): number {
    const raw = this.text(name);
    if (raw === null) return fallback;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max) {
      this.errors.push(`The ${name} setting "${raw}" must be a number from ${min} to ${max}.`);
      return fallback;
    }
    return n;
  }

  choice<T extends string>(name: string, options: readonly T[], fallback: T): T {
    const raw = this.text(name)?.toLowerCase();
    if (raw == null) return fallback;
    if ((options as readonly string[]).includes(raw)) return raw as T;
    this.errors.push(`The ${name} setting "${raw}" must be one of: ${options.join(", ")}.`);
    return fallback;
  }

  flag(name: string, fallback: boolean): boolean {
    const raw = this.text(name)?.toLowerCase();
    if (raw == null) return fallback;
    return !(raw === "false" || raw === "no" || raw === "0" || raw === "off");
  }
}

// ---------- <layout-foundry-gang-sheet> ----------

export type FileKind = "png" | "jpg";

export interface SheetVariant {
  id: string;          // the host's variant id, returned in the event
  lengthMm: number;
  priceMinor: number | null; // price in pence or cents, used only to choose between variants
}

export type PricingConfig =
  | { mode: "length"; stepMicrometres: number; label: string }
  | { mode: "sheets"; variants: SheetVariant[] };

export interface GangSheetConfig {
  units: DisplayUnits;
  filmWidthMm: number;
  spacingMm: number;
  edgeMarginMm: number;
  minLengthMm: number;
  accept: FileKind[];
  dpiWarning: number;
  pricing: PricingConfig;
  printFormat: "png" | "pdf";
  allowRotation: boolean;
  maxFiles: number;
  workerSrc: string | null;
  /**
   * Sticker sheet with cut lines: the margin from the ink to each cut line, in mm (0 to 5, whole
   * tenths), or null for an ordinary gang sheet. With a margin, `spacingMm` and `edgeMarginMm` are
   * already raised to the sticker sheet minimums.
   */
  cutMarginMm: number | null;
  /**
   * Clean-up options the shop offers its shoppers, per design (lib/gangsheet/clean-up.ts): removing a
   * plain background, and making faint pixels solid or clear. Both false by default.
   */
  cleanUp: CleanUpOptions;
  errors: string[];
}

export interface CleanUpOptions {
  background: boolean;
  faint: boolean;
}

export const GANG_SHEET_ATTRIBUTES = [
  "units", "film-width", "spacing", "edge-margin", "min-length", "accept", "dpi-warning",
  "pricing-unit", "sheet-variants", "print-format", "allow-rotation", "max-files", "worker-src", "cut-lines", "clean-up",
] as const;

// "background faint", "background, faint", "faint". "off", "none" or an empty value offer neither.
export function parseCleanUp(value: string | null | undefined): { options: CleanUpOptions; error: string | null } {
  const options = { background: false, faint: false };
  const raw = (value ?? "").trim().toLowerCase();
  if (raw === "" || /^(off|none|false|no)$/.test(raw)) return { options, error: null };
  for (const word of raw.split(/[\s,]+/).filter(Boolean)) {
    if (word !== "background" && word !== "faint") return { options: { background: false, faint: false }, error: `The clean-up setting "${raw}" can list background and faint only.` };
    options[word] = true;
  }
  return { options, error: null };
}

// "1.5", "1.5mm", "0.06in". A bare number is millimetres in every shop: cut margins are quoted in mm.
// "off", "none", "false", "no" or an empty value turn cut lines off.
export function parseCutLines(value: string | null | undefined): { marginMm: number | null; error: string | null } {
  const raw = (value ?? "").trim();
  if (raw === "" || /^(off|none|false|no)$/i.test(raw)) return { marginMm: null, error: null };
  const um = parseLengthMicrometres(raw, "mm");
  const marginMm = um === null ? null : parseCutMargin(um / 1_000);
  if (marginMm === null) return { marginMm: null, error: `The cut-lines setting "${raw}" must be a margin from 0 to ${CUT_MARGIN_MAX_MM} mm, such as 1.5.` };
  return { marginMm, error: null };
}

// "per 10 cm", "10cm", "per 1 ft", "per 12 in". A bare number uses the shop's units.
export function parsePricingUnit(value: string, units: DisplayUnits): { stepMicrometres: number; label: string } | null {
  const trimmed = value.trim().replace(/^per\s+/i, "");
  const um = parseLengthMicrometres(trimmed, units);
  if (um === null || um < 1_000) return null;
  const unit = /[a-z"]+\s*$/i.exec(trimmed)?.[0].trim() ?? units;
  const amount = /^[\d.]+/.exec(trimmed)?.[0] ?? trimmed;
  return { stepMicrometres: um, label: `per ${amount} ${unit === '"' ? "in" : unit}` };
}

// "small:50, medium:100:1500, large:200:2600" = id:length[:price in pence or cents].
export function parseSheetVariants(value: string, units: DisplayUnits): SheetVariant[] | null {
  const variants: SheetVariant[] = [];
  for (const part of value.split(",").map((p) => p.trim()).filter(Boolean)) {
    const [id, length, price] = part.split(":").map((p) => p.trim());
    const lengthMm = length ? parseLengthMm(length, units) : null;
    const priceMinor = price === undefined || price === "" ? null : Number(price);
    if (!id || lengthMm === null || lengthMm < 1 || (priceMinor !== null && (!Number.isSafeInteger(priceMinor) || priceMinor < 0))) return null;
    variants.push({ id, lengthMm, priceMinor });
  }
  return variants.length ? variants : null;
}

export function parseGangSheetConfig(attrs: Attributes): GangSheetConfig {
  const r = new Reader(attrs);
  const units = parseUnits(attrs.units);
  // Common film widths: 56 cm in the UK, 22 in (559 mm) in the US.
  const filmWidthMm = r.length("film-width", units, units === "in" ? 559 : 560, { min: 20, max: 5_000 });
  const cutLines = parseCutLines(r.text("cut-lines"));
  if (cutLines.error) r.errors.push(cutLines.error);
  const cutMarginMm = cutLines.marginMm;
  // A sticker sheet keeps designs twice the cut margin plus 1 mm apart, so cut lines never touch,
  // and the margin plus 1 mm from each edge, so every cut line stays on the film.
  const spacingMm = Math.max(r.length("spacing", units, 5, { max: 100 }), cutMarginMm === null ? 0 : stickerSpacingMm(cutMarginMm));
  const edgeMarginMm = Math.max(r.length("edge-margin", units, 5, { max: 100 }), cutMarginMm === null ? 0 : stickerEdgeMarginMm(cutMarginMm));
  if (2 * edgeMarginMm >= filmWidthMm) r.errors.push("The edge margins leave no printable width.");
  const minLengthMm = r.length("min-length", units, 0);
  const cleanUp = parseCleanUp(r.text("clean-up"));
  if (cleanUp.error) r.errors.push(cleanUp.error);

  let accept: FileKind[] = ["png", "jpg"];
  const acceptRaw = r.text("accept");
  if (acceptRaw) {
    const kinds = acceptRaw.toLowerCase().split(/[\s,]+/).map((k) => k.replace(/^\.|^image\//, ""))
      .map((k) => (k === "jpeg" ? "jpg" : k));
    const valid = kinds.filter((k): k is FileKind => k === "png" || k === "jpg");
    if (valid.length && valid.length === kinds.length) accept = [...new Set(valid)];
    else r.errors.push(`The accept setting "${acceptRaw}" can list png and jpg only.`);
  }

  let pricing: PricingConfig;
  const variantsRaw = r.text("sheet-variants");
  const variants = variantsRaw ? parseSheetVariants(variantsRaw, units) : null;
  if (variantsRaw && !variants) r.errors.push(`The sheet-variants setting "${variantsRaw}" must look like "small:50, large:100:1500".`);
  if (variants) {
    pricing = { mode: "sheets", variants };
  } else {
    const unitRaw = r.text("pricing-unit");
    const parsed = unitRaw ? parsePricingUnit(unitRaw, units) : null;
    if (unitRaw && !parsed) r.errors.push(`The pricing-unit setting "${unitRaw}" must look like "per 10 cm" or "per 12 in".`);
    pricing = {
      mode: "length",
      ...(parsed ?? (units === "in" ? { stepMicrometres: 304_800, label: "per 12 in" } : { stepMicrometres: 100_000, label: "per 10 cm" })),
    };
  }

  return {
    units,
    filmWidthMm,
    spacingMm,
    edgeMarginMm,
    minLengthMm,
    accept,
    dpiWarning: r.integer("dpi-warning", 250, 50, 1_200),
    pricing,
    printFormat: r.choice("print-format", ["png", "pdf"] as const, "png"),
    allowRotation: r.flag("allow-rotation", true),
    maxFiles: r.integer("max-files", 200, 1, 500),
    workerSrc: r.text("worker-src"),
    cutMarginMm,
    cleanUp: cleanUp.options,
    errors: r.errors,
  };
}

// The value for <input type="file" accept="…">.
export function acceptAttribute(kinds: FileKind[]): string {
  return kinds.map((k) => (k === "png" ? ".png,image/png" : ".jpg,.jpeg,image/jpeg")).join(",");
}

// Whole units of the host's product for a packed length. Never less than one.
// Rounds up, so the shopper always pays for at least the film the sheet uses.
export function quantityForLength(lengthMm: number, minLengthMm: number, stepMicrometres: number): { billedLengthMm: number; quantity: number } {
  const billedLengthMm = Math.max(lengthMm, minLengthMm);
  const quantity = Math.max(1, Math.ceil((billedLengthMm * 1_000) / stepMicrometres));
  return { billedLengthMm, quantity };
}

// ---------- <layout-foundry-quantities> ----------

export type QuantityProduct = "tiles" | "flooring" | "paving" | "wallpaper" | "paint" | "decking" | "fencing" | "gravel" | "turf";
export type TilePatternChoice = "straight" | "half-bond";

export interface QuantitiesConfig {
  product: QuantityProduct;
  units: DisplayUnits;
  coverageMm2: number | null;     // area one pack (or one turf roll) covers
  piecesPerPack: number | null;   // tiles, planks, slabs or decking boards in one pack
  pieceSizeMm: [number, number] | null; // tile, plank, slab or decking board: width × length
  jointMm: number;                // grout or joint gap, or the gap between decking boards
  pattern: TilePatternChoice;
  allowancePercent: number;       // starting value; the shopper can change it
  rollWidthMm: number | null;     // wallpaper or turf roll
  rollLengthMm: number | null;
  patternRepeatMm: number;
  match: "straight" | "half-drop";
  trimMm: number;
  spreadRateMm2PerL: number | null; // paint: area one litre covers for one coat
  coats: number;                  // paint: starting value; the shopper can change it
  tinSizesMl: number[];           // paint: tin sizes, smallest first
  joistSpacingMm: number | null;  // decking: optional joist count
  panelWidthMm: number | null;    // fencing
  postWidthMm: number;            // fencing
  densityKgM3: number | null;     // gravel and aggregates
  bagG: number | null;            // gravel and aggregates: mass of one bag
  depthMm: number;                // gravel and aggregates: starting depth; the shopper can change it
  productName: string | null;
  actionLabel: string | null;     // text for an optional confirm button
  workerSrc: string | null;
  errors: string[];
}

export const QUANTITIES_ATTRIBUTES = [
  "product", "units", "coverage", "pieces-per-pack", "tile-size", "joint", "pattern", "allowance",
  "roll-width", "roll-length", "pattern-repeat", "match", "trim", "product-name", "action-label", "worker-src",
  "spread-rate", "coats", "tin-sizes", "joist-spacing", "panel-width", "post-width", "density", "bag-size", "depth",
] as const;

const PRODUCTS = ["tiles", "flooring", "paving", "wallpaper", "paint", "decking", "fencing", "gravel", "turf"] as const;

// A plain string, not String.raw: a call at the top level would stay in the gang sheet bundle.
const NUMBER = "(\\d+(?:\\.\\d+)?|\\.\\d+)";
const US_GALLON_ML = 3_785.411784;
const US_QUART_ML = 946.352946;
const POUND_G = 453.59237;
const SQ_FT_MM2 = 92_903.04;

// "2.5", "2.5L", "500 ml", "1 gal", "1qt". A bare number is litres in metric shops and US gallons in
// imperial shops. Returns whole millilitres, or null.
export function parseVolumeMl(value: string, units: DisplayUnits): number | null {
  const match = new RegExp(String.raw`^\s*${NUMBER}\s*(ml|millilitres?|milliliters?|l|ltr|litres?|liters?|gal|gallons?|qt|quarts?)?\s*$`, "i").exec(value);
  if (!match) return null;
  const unit = (match[2] ?? (units === "in" ? "gal" : "l")).toLowerCase();
  const perUnit = unit.startsWith("m") ? 1 : unit.startsWith("g") ? US_GALLON_ML : unit.startsWith("q") ? US_QUART_ML : 1_000;
  const ml = Math.round(Number(match[1]) * perUnit);
  return Number.isSafeInteger(ml) && ml > 0 ? ml : null;
}

// "1L, 2.5L, 5L, 10L" (also ";" or "|" between sizes). Smallest first, each listed once.
export function parseTinSizes(value: string, units: DisplayUnits): number[] | null {
  const parts = value.split(/[,;|]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0 || parts.length > MAX_TIN_SIZES) return null;
  const sizes: number[] = [];
  for (const part of parts) {
    const ml = parseVolumeMl(part, units);
    if (ml === null || ml < TIN_ML_RANGE[0] || ml > TIN_ML_RANGE[1]) return null;
    sizes.push(ml);
  }
  return [...new Set(sizes)].sort((a, b) => a - b);
}

// "12", "12 m2/l", "400 sq ft/gal". A bare number is m² per litre in metric shops and sq ft per US
// gallon in imperial shops. Returns whole mm² per litre, or null.
export function parseSpreadRate(value: string, units: DisplayUnits): number | null {
  const match = new RegExp(String.raw`^\s*${NUMBER}\s*(m2\s*\/\s*l|m²\s*\/\s*l|m2 per litre|m² per litre|sq ?ft\s*\/\s*gal|ft2\s*\/\s*gal|ft²\s*\/\s*gal)?\s*$`, "i").exec(value);
  if (!match) return null;
  const metric = match[2] ? match[2].toLowerCase().startsWith("m") : units === "cm";
  const perLitre = Math.round(Number(match[1]) * (metric ? 1_000_000 : SQ_FT_MM2 / (US_GALLON_ML / 1_000)));
  return Number.isSafeInteger(perLitre) && perLitre >= SPREAD_RATE_RANGE[0] && perLitre <= SPREAD_RATE_RANGE[1] ? perLitre : null;
}

// "1.6", "1.6 t/m3", "1600 kg/m3". A bare number is tonnes per m³. Returns whole kg per m³, or null.
export function parseDensityKgM3(value: string): number | null {
  const match = new RegExp(String.raw`^\s*${NUMBER}\s*(t\s*\/\s*m3|t\s*\/\s*m³|kg\s*\/\s*m3|kg\s*\/\s*m³)?\s*$`, "i").exec(value);
  if (!match) return null;
  const kg = Math.round(Number(match[1]) * (match[2]?.toLowerCase().startsWith("kg") ? 1 : 1_000));
  return Number.isSafeInteger(kg) && kg >= DENSITY_RANGE[0] && kg <= DENSITY_RANGE[1] ? kg : null;
}

// "20", "20kg", "850 kg", "50 lb", "1 t". A bare number is kilograms in metric shops and pounds in
// imperial shops. Returns whole grams, or null.
export function parseMassG(value: string, units: DisplayUnits): number | null {
  const match = new RegExp(String.raw`^\s*${NUMBER}\s*(g|kg|t|tonnes?|lb|lbs|pounds?)?\s*$`, "i").exec(value);
  if (!match) return null;
  const unit = (match[2] ?? (units === "in" ? "lb" : "kg")).toLowerCase();
  const perUnit = unit === "g" ? 1 : unit === "kg" ? 1_000 : unit.startsWith("t") ? 1_000_000 : POUND_G;
  const g = Math.round(Number(match[1]) * perUnit);
  return Number.isSafeInteger(g) && g >= BAG_G_RANGE[0] && g <= BAG_G_RANGE[1] ? g : null;
}

export function parseQuantitiesConfig(attrs: Attributes): QuantitiesConfig {
  const r = new Reader(attrs);
  // Accept a few everyday spellings ("tile", "floor", "slabs", "deck", "fence").
  const aliases: Record<string, QuantityProduct> = {
    tile: "tiles", floor: "flooring", slabs: "paving", slab: "paving", deck: "decking", fence: "fencing", aggregate: "gravel", aggregates: "gravel",
  };
  const rawProduct = r.text("product")?.toLowerCase() ?? "tiles";
  let finalProduct: QuantityProduct = "tiles";
  if ((PRODUCTS as readonly string[]).includes(rawProduct)) finalProduct = rawProduct as QuantityProduct;
  else if (aliases[rawProduct]) finalProduct = aliases[rawProduct];
  else r.errors.push(`The product setting "${rawProduct}" must be one of: ${PRODUCTS.join(", ")}.`);
  const units = parseUnits(attrs.units);

  let coverageMm2: number | null = null;
  const coverageRaw = r.text("coverage");
  if (coverageRaw) {
    coverageMm2 = parseAreaMm2(coverageRaw, units);
    if (coverageMm2 === null) r.errors.push(`The coverage setting "${coverageRaw}" must be an area such as "1.44" or "1.44 m2".`);
  }

  let pieceSizeMm: [number, number] | null = null;
  const sizeRaw = r.text("tile-size");
  if (sizeRaw) {
    pieceSizeMm = parseSizeMm(sizeRaw, units);
    if (!pieceSizeMm) r.errors.push(`The tile-size setting "${sizeRaw}" must look like "30x60".`);
  }

  const piecesRaw = r.text("pieces-per-pack");
  const piecesPerPack = piecesRaw === null ? null : r.integer("pieces-per-pack", 0, 1, 10_000) || null;

  // Settings for the newer materials, read only when they are given, so an attribute that does not apply
  // to this product is ignored as before.
  const readOptional = <T>(name: string, parse: (raw: string) => T | null, hint: string): T | null => {
    const raw = r.text(name);
    if (raw === null) return null;
    const value = parse(raw);
    if (value === null) r.errors.push(`The ${name} setting "${raw}" ${hint}`);
    return value;
  };
  const spreadRateMm2PerL = readOptional("spread-rate", (v) => parseSpreadRate(v, units), units === "in" ? 'must be an area per gallon such as "400 sq ft/gal".' : 'must be an area per litre such as "12" or "12 m2/l".');
  const tinSizesMl = readOptional("tin-sizes", (v) => parseTinSizes(v, units), `must list up to ${MAX_TIN_SIZES} tin sizes from 0.05 to 100 litres, such as "1L, 2.5L, 5L".`) ?? [];
  const densityKgM3 = readOptional("density", parseDensityKgM3, 'must be tonnes per m³ from 0.1 to 5, such as "1.6".');
  const bagG = readOptional("bag-size", (v) => parseMassG(v, units), 'must be a weight from 0.1 kg to 5 tonnes, such as "20kg" or "850kg".');

  const wallpaper = finalProduct === "wallpaper";
  const defaultJoint = finalProduct === "paving" ? 10 : finalProduct === "tiles" ? 3 : finalProduct === "decking" ? 5 : 0;
  const config: QuantitiesConfig = {
    product: finalProduct,
    units,
    coverageMm2,
    piecesPerPack,
    pieceSizeMm,
    jointMm: r.length("joint", units === "in" ? "in" : "mm", defaultJoint, { max: 1_000 }),
    pattern: r.choice("pattern", ["straight", "half-bond"] as const, "straight"),
    allowancePercent: r.number("allowance", 10, 0, 100),
    rollWidthMm: r.optionalLength("roll-width", units, { max: 10_000 }),
    rollLengthMm: r.optionalLength("roll-length", units === "in" ? "ft" : "m", { max: 1_000_000 }),
    patternRepeatMm: r.length("pattern-repeat", units, 0, { max: 10_000 }),
    match: r.choice("match", ["straight", "half-drop"] as const, "straight"),
    trimMm: r.length("trim", units, 100, { max: 5_000 }),
    spreadRateMm2PerL,
    coats: r.integer("coats", 2, 1, MAX_COATS),
    tinSizesMl,
    joistSpacingMm: r.optionalLength("joist-spacing", units, { min: 100, max: 2_000 }),
    panelWidthMm: r.optionalLength("panel-width", units, { min: 300, max: 5_000 }),
    postWidthMm: r.length("post-width", units, units === "in" ? 102 : 100, { min: 20, max: 300 }),
    densityKgM3,
    bagG,
    depthMm: r.length("depth", units === "in" ? "in" : "mm", units === "in" ? 51 : 50, { min: 1, max: 1_000 }),
    productName: r.text("product-name"),
    actionLabel: r.text("action-label"),
    workerSrc: r.text("worker-src"),
    errors: r.errors,
  };

  if (wallpaper) {
    if (!config.rollWidthMm || !config.rollLengthMm) r.errors.push("Wallpaper needs roll-width and roll-length settings.");
  } else if (finalProduct === "paint") {
    if (!config.spreadRateMm2PerL || config.tinSizesMl.length === 0) r.errors.push("Paint needs spread-rate and tin-sizes settings.");
  } else if (finalProduct === "decking") {
    if (!config.pieceSizeMm) r.errors.push("Decking needs a tile-size setting: the board's covered width × length, such as 14.4x360.");
  } else if (finalProduct === "fencing") {
    if (!config.panelWidthMm) r.errors.push("Fencing needs a panel-width setting.");
  } else if (finalProduct === "gravel") {
    if (!config.densityKgM3 || !config.bagG) r.errors.push("Gravel needs density and bag-size settings.");
  } else if (finalProduct === "turf") {
    if (!(config.rollWidthMm && config.rollLengthMm) && !config.coverageMm2) r.errors.push("Turf needs roll-width and roll-length settings, or coverage (area per roll).");
  } else if (!(config.pieceSizeMm && config.piecesPerPack) && !config.coverageMm2) {
    r.errors.push("Set coverage (area per pack), or tile-size with pieces-per-pack.");
  }
  return config;
}

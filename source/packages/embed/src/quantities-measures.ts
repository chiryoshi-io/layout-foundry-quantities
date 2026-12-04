// Sizes, amounts and lists in the shopper's language, for <layout-foundry-quantities> and its worker
// (the worker's own extras, numbers as given and volumes of gravel, are in quantities-text.ts).
// English goes through format.ts unchanged, so English text is character for character what the
// planner showed before translations. Other languages get their decimal separator and grouping;
// the units (cm, m, m², L, kg) stay as the shop set them.

import type { DisplayUnits } from "./config";
import { formatArea, formatLength, formatMass, formatRoomLength, formatVolume } from "./format";
import { SOURCE_LANGUAGE, type Translator } from "./i18n/translate";

export class Measures {
  readonly lang: string;
  protected readonly english: boolean;
  private readonly grouped: Intl.NumberFormat;
  private readonly separator: string;

  /** `tr` must know "mass.tonnes" (both Quantities catalogues have it). */
  constructor(readonly tr: Translator) {
    this.lang = tr.lang;
    this.english = tr.lang === SOURCE_LANGUAGE;
    this.grouped = new Intl.NumberFormat(this.english ? "en-GB" : tr.lang, { maximumFractionDigits: 1 });
    this.separator = this.english ? "." : tr.decimal(1.5, 1).charAt(1);
  }

  /** "a, b and c". */
  list(items: string[]): string {
    return this.tr.and(items);
  }

  /** A dot-decimal number in formatted text ("3.25 m"), with the language's decimal separator. */
  local(text: string): string {
    return this.english ? text : text.replace(/(\d)\.(\d)/, `$1${this.separator}$2`);
  }

  length(mm: number, u: DisplayUnits): string {
    return this.local(formatLength(mm, u));
  }

  room(mm: number, u: DisplayUnits): string {
    return this.local(formatRoomLength(mm, u));
  }

  area(mm2: number, u: DisplayUnits): string {
    return this.local(formatArea(mm2, u));
  }

  volume(ml: number, u: DisplayUnits): string {
    return this.local(formatVolume(ml, u));
  }

  mass(g: number, u: DisplayUnits): string {
    if (this.english) return formatMass(g, u);
    if (u === "in") return `${this.grouped.format(Number((g / 453.59237).toFixed(1)))} lb`;
    if (g < 1_000_000) return `${this.grouped.format(Number((g / 1_000).toFixed(1)))} kg`;
    return this.tr.t("mass.tonnes", { count: Number((g / 1_000_000).toFixed(2)) });
  }
}

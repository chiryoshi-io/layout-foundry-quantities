// The words <layout-foundry-gang-sheet> shows, in the shopper's language. Pure functions over the
// message catalogues (src/i18n/gang-sheet/), so Node tests can prove that English is word for word
// what the element and lib/gangsheet/clean-up-rules.ts wrote before translations.

import {
  backgroundName,
  cleanUpApplied,
  faintMatters,
  faintPercent,
  type CleanUpChoice,
  type CleanUpState,
  type CleanUpTotals,
} from "../../../lib/gangsheet/clean-up-rules";
import type { DisplayUnits, FileKind } from "./config";
import { formatLength } from "./format";
import { messages as english, type GangSheetKey, type GangSheetMessages } from "./i18n/gang-sheet/en";
import type { SharedKey } from "./i18n/gang-sheet/shared-en";
import { createTranslator, SOURCE_LANGUAGE, type Catalogue, type Params, type Translator } from "./i18n/translate";
import { translateEnglish } from "./i18n/translate-english";

export class SheetText {
  readonly tr: Translator;
  private readonly sharedEnglish: Catalogue;
  private readonly sharedKeys: readonly string[];

  /**
   * English by default. A translation also brings `sharedEnglish` (i18n/gang-sheet/shared-en.ts): the
   * English templates of messages from shared code, so they can be recognised and translated.
   */
  constructor(lang: string = SOURCE_LANGUAGE, messages: GangSheetMessages | typeof english = english, sharedEnglish: Readonly<Record<SharedKey, string>> | null = null) {
    this.tr = createTranslator(lang, messages, english);
    this.sharedEnglish = sharedEnglish ?? {};
    this.sharedKeys = Object.keys(this.sharedEnglish);
  }

  get lang() {
    return this.tr.lang;
  }

  t(key: GangSheetKey | SharedKey, params?: Params): string {
    return this.tr.t(key, params);
  }

  /** "56 cm", "22 in"; "0,5 cm" in German and French. */
  length(mm: number, units: DisplayUnits): string {
    if (this.lang === SOURCE_LANGUAGE) return formatLength(mm, units);
    return units === "in" ? `${this.tr.decimal(mm / 25.4, 1)} in` : `${this.tr.decimal(mm / 10, 1)} cm`;
  }

  /** A decimal written by the shop or the parser ("1.5"), in the shopper's language ("1,5"). */
  number(value: number): string {
    return this.lang === SOURCE_LANGUAGE ? String(value) : this.tr.decimal(value, 3);
  }

  /** English from shared code (worker, image checks, attribute parser), translated when a template matches. */
  shared(text: string): string {
    return translateEnglish(text, this.tr, this.sharedEnglish, this.sharedKeys);
  }

  /** "PNG or JPG". */
  kinds(accept: readonly FileKind[]): string {
    return this.tr.or(accept.map((k) => k.toUpperCase()));
  }

  /** The pricing label the attribute parser wrote ("per 10 cm", "per 0.5 m"). */
  per(label: string): string {
    const match = /^per (.+)$/.exec(label);
    if (!match?.[1] || this.lang === SOURCE_LANGUAGE) return label;
    const amount = match[1].replace(/^(\d+)\.(\d+)/, (_, whole: string, part: string) => this.tr.decimal(Number(`${whole}.${part}`), part.length));
    return this.t("pricing.per", { amount });
  }

  /** The low DPI warning (the element's own, with the shop's level). */
  lowDpi(dpi: number, suggested: number): string {
    return this.t("warning.lowDpi", { dpi: String(dpi), suggested: String(suggested) });
  }

  // ---- clean-up words: the same rules as lib/gangsheet/clean-up-rules.ts, in the shopper's language

  backgroundLabel(state: CleanUpState): string {
    const name = state.background ? backgroundName(state.background) : "plain";
    return this.t(name === "white" ? "cleanUp.removeWhite" : name === "black" ? "cleanUp.removeBlack" : "cleanUp.removePlain");
  }

  faintWarning(state: CleanUpState): string | null {
    if (state.choice.faintThreshold !== null || !faintMatters(state)) return null;
    return this.t("cleanUp.faintWarning", { percent: String(faintPercent(state)), count: state.faintPixels });
  }

  changes(state: CleanUpState): string[] {
    const lines: string[] = [];
    if (state.choice.backgroundTolerance !== null && state.background) {
      const name = backgroundName(state.background);
      lines.push(
        state.backgroundRemoved > 0
          ? this.t(name === "white" ? "cleanUp.whiteRemoved" : name === "black" ? "cleanUp.blackRemoved" : "cleanUp.plainRemoved")
          : this.t("cleanUp.nothingRemoved"),
      );
    }
    if (state.choice.faintThreshold !== null) {
      const fixed = state.faintSolid + state.faintClear;
      lines.push(fixed > 0 ? this.t("cleanUp.faintFixed", { count: fixed }) : this.t("cleanUp.noFaint"));
    }
    return lines;
  }

  status(state: CleanUpState, choice: CleanUpChoice, cleaning: boolean, backgroundOffered = state.background !== null): string {
    if (cleaning) return this.t("cleanUp.working");
    const applied = cleanUpApplied(state);
    const changes = this.changes(state);
    return [
      changes.length ? `${changes.join(". ")}.` : "",
      state.kept ? this.shared(state.kept) : "",
      applied ? this.t("cleanUp.check") : "",
      !applied && backgroundOffered && choice.backgroundTolerance === null ? this.t("cleanUp.edgesOnly") : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  assumption(totals: CleanUpTotals | null | undefined): string | null {
    if (!totals) return null;
    const parts = [
      totals.backgroundDesigns > 0 ? this.t("cleanUp.partBackground", { count: totals.backgroundDesigns }) : "",
      totals.faintDesigns > 0
        ? this.t("cleanUp.partFaint", { count: totals.faintPixels, designs: this.t("cleanUp.designsIn", { count: totals.faintDesigns }) })
        : "",
    ].filter(Boolean);
    if (parts.length === 0) return null;
    const joined = parts.length === 2 ? this.t("cleanUp.both", { first: parts[0] ?? "", second: parts[1] ?? "" }) : (parts[0] ?? "");
    return this.t("cleanUp.assumption", { parts: joined });
  }
}

export const ENGLISH_TEXT = new SheetText();

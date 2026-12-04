// The words of <layout-foundry-quantities> itself in the shopper's language (src/i18n/quantities/ui-*.ts),
// with its sizes and numbers (quantities-measures.ts). English is built in; another language brings the
// shared messages it translates. Its result words, for the worker, come with the result view
// (src/quantities-view.ts).

import type { QuantitiesTranslation } from "./i18n/quantities/index";
import { ui as english, type QuantitiesUiKey } from "./i18n/quantities/ui-en";
import { createTranslator, SOURCE_LANGUAGE, type Catalogue, type Params, type Translator } from "./i18n/translate";
import { Measures } from "./quantities-measures";

export class QuantitiesText extends Measures {
  // A translation brings the matching of shared English messages (i18n/quantities/shared.ts), so an
  // English page does not load it.
  private readonly sharedTr: Translator | null;
  private readonly translateShared: QuantitiesTranslation["translateShared"] | null;
  private readonly translatedUi: Catalogue | null;
  private resultTr: Translator | null = null;

  constructor(lang: string = SOURCE_LANGUAGE, translation: QuantitiesTranslation | null = null) {
    super(createTranslator(lang, translation?.ui ?? english, english));
    this.sharedTr = translation ? createTranslator(lang, translation.shared, translation.sharedEnglish) : null;
    this.translateShared = translation?.translateShared ?? null;
    this.translatedUi = translation?.ui ?? null;
  }

  t(key: QuantitiesUiKey, params?: Params): string {
    return this.tr.t(key, params);
  }

  /**
   * The words around a result, which the result view brings in English (i18n/quantities/ui-result-en.ts):
   * this language's own words for them, else that English.
   */
  resultWords(englishWords: Catalogue): Translator {
    return (this.resultTr ??= createTranslator(this.lang, this.translatedUi ?? englishWords, englishWords));
  }

  /** English from shared code (settings errors, worker start-up), translated when a template matches. */
  shared(text: string): string {
    return this.sharedTr && this.translateShared ? this.translateShared(text, this.sharedTr) : text;
  }
}

export const ENGLISH_TEXT = new QuantitiesText();

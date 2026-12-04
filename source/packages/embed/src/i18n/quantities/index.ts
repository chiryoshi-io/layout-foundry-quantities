// Languages of <layout-foundry-quantities>. English is built into the element and its worker. Every
// other language is a small file (lf-quantities-de-<version>.js) with the element's words and those of
// the settings messages, loaded from beside the element only on a page in that language, at the same
// time as the English templates it translates and the matching that finds them (shared.ts). The
// result words (core-de.ts) are a file of their own, which the result view (src/quantities-view.ts,
// CORE) loads when the shopper starts on the form: the element sends them to its worker with each
// request, so the worker loads nothing, and a page where nobody uses the planner never loads them.
//
// The language files are built on their own (build.mjs), all with one version: a hash of every
// language file, so each file's name changes whenever any language's words do, and the element needs
// one file name pattern instead of a line per language (the element must stay under 10 KB gzip).
//
// To add a language: copy de.ts and core-de.ts to <lang>.ts and core-<lang>.ts, translate every message
// (keep the keys and the {placeholders}), and add the language below and a line to CORE in
// src/quantities-view.ts. test/quantities-i18n.test.ts fails until the files and the lines exist.

import type { Translator } from "../translate";
import type { QuantitiesSharedMessages, shared } from "./shared-en";
import type { QuantitiesUiMessages } from "./ui-en";

export interface QuantitiesTranslation {
  ui: QuantitiesUiMessages;
  /** The language's words for the shared English messages. */
  shared: QuantitiesSharedMessages;
  /** The English templates of those messages, to recognise them. */
  sharedEnglish: typeof shared;
  /** A shared English message in the language of `tr`, a translator over `shared` (shared.ts). */
  translateShared: (text: string, tr: Translator) => string;
}

type LanguageFile = Pick<QuantitiesTranslation, "ui" | "shared">;

export const SUPPORTED_LANGUAGES = ["en", "de", "fr", "es", "nl", "it"];

// The version of the built language files, which build.mjs gives the element. It is not defined when
// the tests run this source, which loads ./<lang>.ts instead.
declare const LF_QUANTITIES_WORDS: string | undefined;

/** A language's file and shared.ts, asked for together so neither waits for the other. */
export function loadLanguage(lang: string): Promise<QuantitiesTranslation> {
  const file = typeof LF_QUANTITIES_WORDS === "string" ? `./lf-quantities-${lang}-${LF_QUANTITIES_WORDS}.js` : `./${lang}.ts`;
  return Promise.all([import(file) as Promise<LanguageFile>, import("./shared")]).then(([words, matching]) => ({ ...words, ...matching }));
}

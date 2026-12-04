// Languages of <layout-foundry-gang-sheet>. English is built into the element. Every other language
// is its own small file (lf-gang-sheet-de-<hash>.js), loaded from beside the element only on a page
// in that language, together with the English templates it translates (shared-en.ts).
//
// To add a language: copy de.ts to <lang>.ts, translate every message (keep the keys and the
// {placeholders}), and add one line below. test/i18n.test.ts fails until the file and its line exist.

import type { GangSheetMessages } from "./en";
import type { shared } from "./shared-en";

export interface Translation {
  messages: GangSheetMessages;
  shared: typeof shared;
}

const withShared = (load: () => Promise<{ messages: GangSheetMessages }>) => async (): Promise<Translation> => {
  const [{ messages }, { shared }] = await Promise.all([load(), import("./shared-en")]);
  return { messages, shared };
};

export const LANGUAGES: Readonly<Record<string, () => Promise<Translation>>> = {
  de: withShared(() => import("./de")),
  fr: withShared(() => import("./fr")),
  es: withShared(() => import("./es")),
  nl: withShared(() => import("./nl")),
  it: withShared(() => import("./it")),
};

export const SUPPORTED_LANGUAGES = ["en", ...Object.keys(LANGUAGES)];

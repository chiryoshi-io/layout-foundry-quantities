// The English messages <layout-foundry-quantities> gets from code it shares (shared-en.ts), and the
// matching that finds their translation. Only a page in another language needs them, so the element
// loads this file with a translation (index.ts) and an English page never does.

import type { Translator } from "../translate";
import { translateEnglish } from "../translate-english";
import { shared } from "./shared-en";

const KEYS = Object.keys(shared);

export { shared as sharedEnglish };

/** `text` from shared English code in the language of `tr` (a translator over the shared messages). */
export function translateShared(text: string, tr: Translator): string {
  return translateEnglish(text, tr, shared, KEYS);
}

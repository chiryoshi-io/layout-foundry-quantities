// English text from shared code. Some messages are written in English by code that both the site and
// the elements use (the worker, the image checks, the attribute parser). An element translates them
// where it shows them: each such English message has a key, and its English template is matched
// against the text, with every {placeholder} standing for any text. A message that matches no
// template is shown as it came.
//
// This file imports nothing from translate.ts but types, so the Quantities element's build can put it
// in the chunk that loads with a translation: English pages never load it.

import type { Catalogue, Translator } from "./translate";

const compiled = new WeakMap<object, { key: string; pattern: RegExp }[]>();

function patterns(english: Catalogue, keys: readonly string[]) {
  let list = compiled.get(keys);
  if (!list) {
    list = keys.flatMap((key) => {
      const message = english[key];
      if (typeof message !== "string") return [];
      const seen = new Set<string>();
      const source = message
        .split(/(\{\w+\})/)
        .map((part) => {
          if (!/^\{\w+\}$/.test(part)) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const name = part.slice(1, -1);
          if (seen.has(name)) return `\\k<${name}>`;
          seen.add(name);
          return `(?<${name}>[\\s\\S]*?)`;
        })
        .join("");
      return [{ key, pattern: new RegExp(`^${source}$`) }];
    });
    compiled.set(keys, list);
  }
  return list;
}

/** The key and placeholder values of an English message from shared code, or null. */
export function matchEnglish(text: string, english: Catalogue, keys: readonly string[]): { key: string; params: Record<string, string> } | null {
  for (const { key, pattern } of patterns(english, keys)) {
    const match = pattern.exec(text);
    if (match) return { key, params: { ...(match.groups ?? {}) } };
  }
  return null;
}

/**
 * An English message from shared code in the translator's language. Text of several sentences is
 * tried whole first, then sentence by sentence. Unknown text stays as it is; English stays untouched.
 * `value`, when given, rewrites each placeholder's English text (a number or a name) for the language.
 */
export function translateEnglish(text: string, tr: Translator, english: Catalogue, keys: readonly string[], value?: (text: string) => string): string {
  if (tr.lang === "en" || text === "") return text;
  const translate = (found: { key: string; params: Record<string, string> }) => {
    if (value) for (const name of Object.keys(found.params)) found.params[name] = value(found.params[name]!);
    return tr.t(found.key, found.params);
  };
  const whole = matchEnglish(text, english, keys);
  if (whole) return translate(whole);
  const sentences = text.split(/(?<=[.:])\s+(?=[A-Z"])/);
  if (sentences.length < 2) return text;
  return sentences
    .map((sentence) => {
      const found = matchEnglish(sentence, english, keys);
      return found ? translate(found) : sentence;
    })
    .join(" ");
}

// Message catalogues and the translator. No dependencies: Intl.PluralRules, Intl.NumberFormat and
// Intl.ListFormat do the language rules. packages/embed/src/i18n/translate.ts and
// apps/src/i18n/translate.ts are the same file; apps/test/i18n.test.ts keeps them identical.
//
// A catalogue maps a key to a message. A message is a string with {placeholders}, or plural forms
// chosen by the `count` parameter with Intl.PluralRules ({ one, other }; French and German need no
// more). English is the source: every other language has exactly the same keys and placeholders,
// which the tests check.
//
// English output never goes through Intl number formats that could differ from the code it
// replaced: counts use toLocaleString("en-GB") as before, and decimals use the same toFixed trim.
//
// Recognising English text from shared code, to translate it, is in packages/embed/src/i18n/
// translate-english.ts: only the embed elements need it, and the Quantities element loads it with a
// translation only.

export type PluralMessage = { zero?: string; one?: string; two?: string; few?: string; many?: string; other: string };
export type Message = string | PluralMessage;
export type Catalogue<K extends string = string> = Readonly<Record<K, Message>>;
export type Params = Readonly<Record<string, string | number>>;

export const SOURCE_LANGUAGE = "en";

export interface Translator {
  /** Primary language subtag: "en", "de" or "fr". */
  readonly lang: string;
  /** The message for `key` with its placeholders filled. Numbers are formatted as counts (grouped). */
  t(key: string, params?: Params): string;
  /** A whole number with the language's grouping: 1,240 / 1.240 / 1 240. */
  count(n: number): string;
  /** A decimal rounded to `digits` places, trailing zeros dropped, no grouping: 0.5 / 0,5. */
  decimal(n: number, digits: number): string;
  /** "PNG or JPG", "PNG oder JPG", "PNG ou JPG". */
  or(items: readonly string[]): string;
  /** "a, b and c", "a, b und c", "a, b et c" (no comma before "and" in English). */
  and(items: readonly string[]): string;
}

/** "de-DE" → "de"; null for an empty or malformed tag. */
export function primaryLanguage(tag: string | null | undefined): string | null {
  const match = /^\s*([A-Za-z]{2,3})(?:[-_][A-Za-z0-9-_]*)?\s*$/.exec(tag ?? "");
  return match?.[1] ? match[1].toLowerCase() : null;
}

/**
 * The language to use: the first tag that is set decides (a shop's own setting before the page's),
 * and an unsupported language falls back to English.
 */
export function chooseLanguage(tags: readonly (string | null | undefined)[], supported: readonly string[]): string {
  for (const tag of tags) {
    if (tag === null || tag === undefined || tag.trim() === "") continue;
    const lang = primaryLanguage(tag);
    return lang !== null && supported.includes(lang) ? lang : SOURCE_LANGUAGE;
  }
  return SOURCE_LANGUAGE;
}

/** Placeholder names in a message, sorted and without repeats (all plural forms together). */
export function placeholders(message: Message): string[] {
  const texts = typeof message === "string" ? [message] : Object.values(message).filter((v): v is string => typeof v === "string");
  const names = new Set<string>();
  for (const text of texts) for (const match of text.matchAll(/\{(\w+)\}/g)) if (match[1]) names.add(match[1]);
  return [...names].sort();
}

const fill = (text: string, values: Readonly<Record<string, string>>) => text.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);

/** Same rounding as the code before translations: toFixed, then trailing zeros dropped. */
const trimmed = (n: number, digits: number) => Number(n.toFixed(digits));

export function createTranslator(lang: string, messages: Catalogue, fallback: Catalogue = messages): Translator {
  const english = lang === SOURCE_LANGUAGE;
  const plurals = new Intl.PluralRules(lang);
  const counts = new Intl.NumberFormat(english ? "en-GB" : lang);
  const decimals = new Map<number, Intl.NumberFormat>();
  const lists = new Intl.ListFormat(english ? "en-GB" : lang, { type: "disjunction" });
  const allOf = new Intl.ListFormat(english ? "en-GB" : lang, { type: "conjunction" });
  const count = (n: number) => counts.format(n);
  return {
    lang,
    count,
    decimal(n, digits) {
      if (english) return String(trimmed(n, digits));
      let format = decimals.get(digits);
      if (!format) decimals.set(digits, (format = new Intl.NumberFormat(lang, { maximumFractionDigits: digits, useGrouping: false })));
      return format.format(trimmed(n, digits));
    },
    or(items) {
      return english ? items.join(" or ") : lists.format(items);
    },
    and(items) {
      if (!english) return allOf.format(items);
      return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
    },
    t(key, params = {}) {
      const message = messages[key] ?? fallback[key];
      if (message === undefined) return key;
      const values: Record<string, string> = {};
      for (const [name, value] of Object.entries(params)) values[name] = typeof value === "number" ? count(value) : value;
      if (typeof message === "string") return fill(message, values);
      const n = typeof params.count === "number" ? params.count : Number(params.count);
      const form = message[plurals.select(n)] ?? message.other;
      return fill(form, values);
    },
  };
}

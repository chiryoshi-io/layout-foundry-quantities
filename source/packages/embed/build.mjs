// Builds the embeddable widgets into dist/: one ES module per element, its worker, and the PDF chunk
// the gang sheet worker loads only when a shop asks for PDF print files. Prints a size report and
// writes it to dist/size-report.json.
//
// Usage: node build.mjs

import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");
const lazyPdf = join(here, "src", "lazy-export-pdf.ts");

// The site's worker core imports the PDF exporter statically. Inside the embed worker, swap in a lazy
// stand-in so pdf-lib is split into its own chunk. pdf-lib always resolves to this package's copy, so
// the build needs only this package's own `npm ci`.
const embedResolution = {
  name: "embed-resolution",
  setup(b) {
    b.onResolve({ filter: /\/export-pdf$/ }, (args) =>
      args.importer.endsWith(join("lib", "gangsheet", "worker-core.ts")) ? { path: lazyPdf } : undefined,
    );
    b.onResolve({ filter: /^pdf-lib$/ }, (args) =>
      args.resolveDir === here ? undefined : b.resolve("pdf-lib", { resolveDir: here, kind: args.kind }),
    );
  },
};

/** RFC 4648 base32 without padding (A to Z, 2 to 7), the alphabet of esbuild's file hashes. */
function base32(bytes) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return bits > 0 ? out + alphabet[(value << (5 - bits)) & 31] : out;
}

const common = {
  bundle: true,
  format: "esm",
  target: ["chrome109", "firefox115", "safari16.4"],
  minify: true,
  legalComments: "eof",
  logLevel: "warning",
  plugins: [embedResolution],
};

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

// Elements: built one at a time, so they share no chunk and a host can load one without the other.
// Each element has English built in; each other language is its own small file
// (lf-gang-sheet-de-<hash>.js, lf-quantities-de-<version>.js), which the element imports from beside
// itself only for that language.
await build({
  ...common,
  entryPoints: { "lf-gang-sheet": join(here, "src/gang-sheet.ts") },
  outdir: dist,
  splitting: true,
  chunkNames: "lf-gang-sheet-[name]-[hash]",
});

// The planner's language files (src/i18n/quantities/<lang>.ts) are built on their own, with one
// version for all of them: the first 8 characters of a base32 SHA-256 of every file, as esbuild writes
// a hash. Any change to any language's words gives every file a new name, so no host serves an old
// file under a new element, and the element imports them with one pattern instead of a line each
// (src/i18n/quantities/index.ts), which keeps it under 10 KB gzip.
const quantitiesWords = join(here, "src", "i18n", "quantities");
const wordFiles = (await readdir(quantitiesWords)).filter((name) => /^[a-z]{2}\.ts$/.test(name)).sort();
const words = await build({
  ...common,
  entryPoints: Object.fromEntries(wordFiles.map((name) => [name.slice(0, 2), join(quantitiesWords, name)])),
  outdir: dist,
  write: false,
});
const versionHash = createHash("sha256");
for (const file of words.outputFiles) versionHash.update(`${basename(file.path)}\n`).update(file.contents);
const wordsVersion = base32(versionHash.digest()).slice(0, 8);
for (const file of words.outputFiles) await writeFile(join(dist, `lf-quantities-${basename(file.path, ".js")}-${wordsVersion}.js`), file.contents);
await build({
  ...common,
  entryPoints: { "lf-quantities": join(here, "src/quantities.ts") },
  outdir: dist,
  splitting: true,
  chunkNames: "lf-quantities-[name]-[hash]",
  define: { LF_QUANTITIES_WORDS: JSON.stringify(wordsVersion) },
});

// Workers. The gang sheet worker keeps pdf-lib in a separate chunk; each worker is built on its own so
// they share no chunk files.
await build({
  ...common,
  entryPoints: { "lf-gang-sheet.worker": join(here, "src/gang-sheet.worker.ts") },
  outdir: dist,
  splitting: true,
  chunkNames: "lf-gang-sheet-[name]-[hash]",
});
await build({
  ...common,
  entryPoints: { "lf-quantities.worker": join(here, "src/quantities.worker.ts") },
  outdir: dist,
});

// Size report.
const files = [];
for (const name of (await readdir(dist)).sort()) {
  if (!name.endsWith(".js")) continue;
  const bytes = await readFile(join(dist, name));
  files.push({ file: name, bytes: (await stat(join(dist, name))).size, gzipBytes: gzipSync(bytes, { level: 9 }).length });
}
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const report = { builtAt: new Date().toISOString(), files };
await writeFile(join(dist, "size-report.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log("Layout Foundry embed build (dist/)");
for (const f of files) console.log(`  ${f.file.padEnd(40)} ${kb(f.bytes).padStart(10)}  ${kb(f.gzipBytes).padStart(10)} gzip`);
console.log(`Output: ${resolve(dist)}`);

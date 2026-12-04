# How assets/embed/ is built

The JavaScript in `assets/embed/` is the Layout Foundry embed element, bundled and minified with
esbuild. This folder holds the TypeScript it is built from and the build script, with the same
folder layout as the Layout Foundry repository. This code is part of the plugin and is licensed
GPL-2.0-or-later with it.

1. Copy this folder's contents into an empty folder.
2. In `packages/embed/`, run `npm install esbuild@0.28.1 pdf-lib@1.17.1`.
3. Run `node build.mjs` in `packages/embed/`. The files appear in `packages/embed/dist/`. This
   plugin uses the files whose names start with `lf-quantities`; the build also makes the other
   Layout Foundry element.

The build bundles each entry point as an ES module for chrome109, firefox115 and safari16.4. In the
gang sheet worker, `src/lazy-export-pdf.ts` replaces the direct import of the PDF exporter, so
pdf-lib stays in its own chunk and loads only for PDF print files.

Entry points for layout-foundry-quantities:
- packages/embed/src/quantities.ts
- packages/embed/src/quantities.worker.ts
- packages/embed/src/i18n/quantities/de.ts
- packages/embed/src/i18n/quantities/es.ts
- packages/embed/src/i18n/quantities/fr.ts
- packages/embed/src/i18n/quantities/it.ts
- packages/embed/src/i18n/quantities/nl.ts

npm packages used: pdf-lib.
pdf-lib 1.17.1 is MIT licensed; its source is at https://github.com/Hopding/pdf-lib.

Files (69):
- lib/gangsheet/clean-up-rules.ts
- lib/gangsheet/clean-up.ts
- lib/gangsheet/contract.ts
- lib/gangsheet/cut-lines.ts
- lib/gangsheet/cut-rules.ts
- lib/gangsheet/export-pdf.ts
- lib/gangsheet/export-png.ts
- lib/gangsheet/geometry.ts
- lib/gangsheet/measure.ts
- lib/gangsheet/panels.ts
- lib/gangsheet/png.ts
- lib/gangsheet/protocol.ts
- lib/gangsheet/shape-mask.ts
- lib/gangsheet/trim.ts
- lib/gangsheet/types.ts
- lib/gangsheet/worker-core.ts
- lib/tile.ts
- lib/wallpaper.ts
- packages/embed/build.mjs
- packages/embed/src/config.ts
- packages/embed/src/format.ts
- packages/embed/src/gang-sheet-text.ts
- packages/embed/src/gang-sheet.ts
- packages/embed/src/gang-sheet.worker.ts
- packages/embed/src/i18n/gang-sheet/de.ts
- packages/embed/src/i18n/gang-sheet/en.ts
- packages/embed/src/i18n/gang-sheet/es.ts
- packages/embed/src/i18n/gang-sheet/fr.ts
- packages/embed/src/i18n/gang-sheet/index.ts
- packages/embed/src/i18n/gang-sheet/it.ts
- packages/embed/src/i18n/gang-sheet/nl.ts
- packages/embed/src/i18n/gang-sheet/shared-en.ts
- packages/embed/src/i18n/quantities/core-de.ts
- packages/embed/src/i18n/quantities/core-en.ts
- packages/embed/src/i18n/quantities/core-es.ts
- packages/embed/src/i18n/quantities/core-fr.ts
- packages/embed/src/i18n/quantities/core-it.ts
- packages/embed/src/i18n/quantities/core-nl.ts
- packages/embed/src/i18n/quantities/de.ts
- packages/embed/src/i18n/quantities/es.ts
- packages/embed/src/i18n/quantities/fr.ts
- packages/embed/src/i18n/quantities/index.ts
- packages/embed/src/i18n/quantities/it.ts
- packages/embed/src/i18n/quantities/nl.ts
- packages/embed/src/i18n/quantities/shared-en.ts
- packages/embed/src/i18n/quantities/shared.ts
- packages/embed/src/i18n/quantities/ui-en.ts
- packages/embed/src/i18n/quantities/ui-result-en.ts
- packages/embed/src/i18n/translate-english.ts
- packages/embed/src/i18n/translate.ts
- packages/embed/src/lazy-export-pdf.ts
- packages/embed/src/materials.ts
- packages/embed/src/payload.ts
- packages/embed/src/quantities-core.ts
- packages/embed/src/quantities-measures.ts
- packages/embed/src/quantities-payload.ts
- packages/embed/src/quantities-text.ts
- packages/embed/src/quantities-ui-text.ts
- packages/embed/src/quantities-view.ts
- packages/embed/src/quantities.ts
- packages/embed/src/quantities.worker.ts
- packages/embed/src/styles.ts
- packages/embed/src/worker-client.ts
- packages/embed/src/worker-protocol.ts
- packages/embed/tsconfig.json
- packages/engine/fixed-sheets.ts
- packages/engine/shape-strip.ts
- packages/engine/strip.ts
- tsconfig.json

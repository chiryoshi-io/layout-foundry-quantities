// Stand-in for lib/gangsheet/export-pdf.ts inside the embed worker (swapped in by build.mjs).
// pdf-lib is most of the worker's size, so it lives in its own chunk and loads only when a shop
// asks for PDF print files. The worker preloads it at start-up in that case, so the chunk still
// arrives as part of the page load and nothing is fetched while the shopper works.

import type { exportPdf as ExportPdf } from "../../../lib/gangsheet/export-pdf";

let loading: Promise<typeof import("../../../lib/gangsheet/export-pdf")> | null = null;

export function preloadPdf() {
  loading ??= import("../../../lib/gangsheet/export-pdf");
  return loading;
}

export const exportPdf: typeof ExportPdf = async (...args) => (await preloadPdf()).exportPdf(...args);

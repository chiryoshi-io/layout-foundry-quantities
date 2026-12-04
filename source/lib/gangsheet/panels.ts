// Split a tall sheet into numbered horizontal panels so each panel fits inside browser canvas limits.
// Limits used (the tightest common values across current browsers):
//   - 32,767 px on any side
//   - 268,435,456 px in total area (16,384 × 16,384)

export const MAX_CANVAS_SIDE = 32_767;
export const MAX_CANVAS_AREA = 268_435_456;

export interface Panel {
  number: number;      // 1-based, top to bottom, for file names such as "sheet-panel-2-of-3.png"
  count: number;
  yPx: number;         // first pixel row of the sheet in this panel
  heightPx: number;
  widthPx: number;
}

export interface PanelLimits {
  maxSide: number;
  maxArea: number;
}

// Returns one panel when the sheet fits. Panels are near-equal in height, which reads better than one short last panel.
// Throws when the sheet is too wide for any panel: horizontal panels cannot fix width, so the caller should offer PDF.
export function planPanels(
  widthPx: number,
  heightPx: number,
  limits: PanelLimits = { maxSide: MAX_CANVAS_SIDE, maxArea: MAX_CANVAS_AREA },
): Panel[] {
  if (!Number.isInteger(widthPx) || !Number.isInteger(heightPx) || widthPx < 1 || heightPx < 1) {
    throw new Error("Sheet size must be whole pixels, at least 1 × 1.");
  }
  if (widthPx > limits.maxSide) {
    throw new Error(`The sheet is ${widthPx} px wide, over the browser limit of ${limits.maxSide} px. Export as PDF instead.`);
  }
  const maxRows = Math.min(limits.maxSide, Math.floor(limits.maxArea / widthPx));
  const count = Math.ceil(heightPx / maxRows);
  const baseHeight = Math.ceil(heightPx / count);
  const panels: Panel[] = [];
  for (let i = 0, y = 0; i < count; i++) {
    const h = Math.min(baseHeight, heightPx - y);
    panels.push({ number: i + 1, count, yPx: y, heightPx: h, widthPx });
    y += h;
  }
  return panels;
}

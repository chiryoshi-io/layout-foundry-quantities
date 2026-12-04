// L3 contract type, exactly as recorded in BUILD-STATUS.md ("Interface contracts").

export interface DesignAsset {
  id: string;
  fileName: string;
  pixelWidth: number;
  pixelHeight: number;
  trimmed: { x: number; y: number; width: number; height: number }; // visible box in pixels
  dpi: number | null;               // from the PNG pHYs chunk, if present
  widthMm: number;                  // physical size after trimming
  heightMm: number;
  effectiveDpi: number;
  warnings: string[];
}

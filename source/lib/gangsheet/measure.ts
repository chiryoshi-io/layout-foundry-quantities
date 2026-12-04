// Millimetre, DPI and pixel maths, plus the quality warnings shown beside each design.
// Rule from AGENTS.md: engines use integer millimetres; convert only at the input and display boundaries.
// So every function that returns a length in mm returns a whole number.

import type { PixelBox } from "./trim";

export const MM_PER_INCH = 25.4;
export const DEFAULT_ASSUMED_DPI = 300;      // used only when a file states no DPI and the user has not set a width
export const LOW_DPI_WARNING = 250;          // effective DPI below this gets a warning
export const LARGE_FILE_BYTES = 50 * 1024 * 1024;   // 50 MB on disk
export const LARGE_IMAGE_PIXELS = 100_000_000;      // 100 megapixels ≈ 400 MB once decoded to RGBA

// Hard limits, checked from the file header before the browser decodes anything. A small file can
// declare a huge image (a "decompression bomb"): 40,000 × 40,000 px would need 6.4 GB as RGBA and
// crash the tab. 150 megapixels covers a 22 × 60 inch sheet at 300 DPI (about 119 MP).
export const MAX_IMAGE_PIXELS = 150_000_000;
export const MAX_IMAGE_SIDE_PX = 32_767;           // the largest canvas side Chrome and Firefox accept
export const MAX_FILE_BYTES = 200 * 1024 * 1024;   // 200 MB on disk, checked before the file is read

// Returns a plain-English reason when an image is too large to open safely, or null when it is fine.
export function imageLimitProblem(width: number, height: number, fileBytes: number): string | null {
  if (fileBytes > MAX_FILE_BYTES) {
    return `The file is larger than ${MAX_FILE_BYTES / (1024 * 1024)} MB, so the builder cannot open it.`;
  }
  if (!(width >= 1 && height >= 1)) return "The file does not state a usable image size.";
  if (width > MAX_IMAGE_SIDE_PX || height > MAX_IMAGE_SIDE_PX || width * height > MAX_IMAGE_PIXELS) {
    const mp = Math.round((width * height) / 1_000_000);
    return `The image is ${width} × ${height} px (${mp} megapixels). The builder opens images up to ${MAX_IMAGE_SIDE_PX} px on a side and ${MAX_IMAGE_PIXELS / 1_000_000} megapixels.`;
  }
  return null;
}

// Physical length of a pixel run at a DPI, rounded to a whole millimetre (minimum 1 mm).
export function pixelsToMm(pixels: number, dpi: number): number {
  if (!(dpi > 0)) throw new Error("DPI must be a positive number.");
  return Math.max(1, Math.round((pixels / dpi) * MM_PER_INCH));
}

// Pixel count for a length at a DPI, rounded to a whole pixel (minimum 1 px).
export function mmToPixels(mm: number, dpi: number): number {
  if (!(dpi > 0)) throw new Error("DPI must be a positive number.");
  return Math.max(1, Math.round((mm / MM_PER_INCH) * dpi));
}

// Resolution the print will really have when `pixels` are stretched over `mm`. Rounded down, so a warning is never missed.
export function effectiveDpi(pixels: number, mm: number): number {
  if (!(mm > 0)) throw new Error("Length must be a positive number of millimetres.");
  return Math.floor((pixels * MM_PER_INCH) / mm);
}

export interface SizeInput {
  trimmed: PixelBox;
  fileDpi: number | null;        // from pHYs or JFIF
  userWidthMm?: number | null;   // user override, e.g. a design with no DPI; wins over the file DPI
}

export interface PhysicalSize {
  widthMm: number;
  heightMm: number;
  effectiveDpi: number;          // lower of the two axes
  sizeSource: "user" | "file" | "assumed";
}

// Work out the print size of the trimmed design.
export function physicalSize({ trimmed, fileDpi, userWidthMm }: SizeInput): PhysicalSize {
  if (userWidthMm != null) {
    const widthMm = Math.round(userWidthMm);
    if (!(widthMm >= 1)) throw new Error("Width must be at least 1 mm.");
    // Keep the aspect ratio of the visible box.
    const heightMm = Math.max(1, Math.round((widthMm * trimmed.height) / trimmed.width));
    return {
      widthMm,
      heightMm,
      effectiveDpi: Math.min(effectiveDpi(trimmed.width, widthMm), effectiveDpi(trimmed.height, heightMm)),
      sizeSource: "user",
    };
  }
  const dpi = fileDpi ?? DEFAULT_ASSUMED_DPI;
  const widthMm = pixelsToMm(trimmed.width, dpi);
  const heightMm = pixelsToMm(trimmed.height, dpi);
  return {
    widthMm,
    heightMm,
    effectiveDpi: Math.min(effectiveDpi(trimmed.width, widthMm), effectiveDpi(trimmed.height, heightMm)),
    sizeSource: fileDpi == null ? "assumed" : "file",
  };
}

export interface WarningInput {
  format: "png" | "jpeg";
  hasTransparency: boolean;
  size: PhysicalSize;
  fileBytes: number;
  pixelWidth: number;
  pixelHeight: number;
  usableFilmWidthMm?: number;    // film width minus both edge margins; omit to skip the width check
}

// Plain-English warnings (UK spelling). They inform; they never block the user.
export function qualityWarnings(input: WarningInput): string[] {
  const warnings: string[] = [];
  const { size } = input;

  if (input.format === "jpeg") {
    warnings.push("JPG files have no transparency, so the background will print as a solid block. Use a transparent PNG if you can.");
  } else if (!input.hasTransparency) {
    warnings.push("This PNG has no transparent pixels, so its whole rectangle will print. Check that the background was removed.");
  }
  if (size.sizeSource === "assumed") {
    warnings.push(`The file does not state its resolution, so we assumed ${DEFAULT_ASSUMED_DPI} DPI. Set the width you want in cm or inches.`);
  }
  if (size.effectiveDpi < LOW_DPI_WARNING) {
    warnings.push(`Effective resolution is ${size.effectiveDpi} DPI at this size, below the ${LOW_DPI_WARNING} DPI we suggest. The print may look soft or blocky; use a larger original or print it smaller.`);
  }
  if (input.fileBytes > LARGE_FILE_BYTES || input.pixelWidth * input.pixelHeight > LARGE_IMAGE_PIXELS) {
    const mb = Math.round(input.fileBytes / (1024 * 1024));
    const mp = Math.round((input.pixelWidth * input.pixelHeight) / 1_000_000);
    warnings.push(`This is a very large file (${mb} MB, ${mp} megapixels). It may be slow on phones and older computers.`);
  }
  if (input.usableFilmWidthMm != null) {
    const film = input.usableFilmWidthMm;
    if (size.widthMm > film && size.heightMm > film) {
      warnings.push(`At ${size.widthMm} × ${size.heightMm} mm this design is wider than the printable film (${film} mm) in both directions, so it cannot be placed. Make it smaller.`);
    } else if (size.widthMm > film) {
      warnings.push(`At ${size.widthMm} mm wide this design is wider than the printable film (${film} mm). It fits only if it is turned sideways.`);
    }
  }
  return warnings;
}

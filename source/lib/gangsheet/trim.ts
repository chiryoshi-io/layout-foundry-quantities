// Find the visible box of an RGBA image: the smallest rectangle holding every pixel with alpha > 0.
// Pure function over a raw buffer (4 bytes per pixel, row by row), so it runs in Node tests and in the worker.

export interface PixelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Returns null when every pixel is fully transparent (nothing to print).
export function findVisibleBox(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number): PixelBox | null {
  if (rgba.length < width * height * 4) throw new Error("The pixel buffer is smaller than width × height × 4.");
  const rowHasInk = (y: number): boolean => {
    for (let i = y * width * 4 + 3, end = (y + 1) * width * 4; i < end; i += 4) if (rgba[i] > 0) return true;
    return false;
  };
  const columnHasInk = (x: number, top: number, bottom: number): boolean => {
    for (let y = top; y <= bottom; y++) if (rgba[(y * width + x) * 4 + 3] > 0) return true;
    return false;
  };

  // Scan inwards from each edge; stop at the first row or column that has a visible pixel.
  let top = 0;
  while (top < height && !rowHasInk(top)) top++;
  if (top === height) return null;
  let bottom = height - 1;
  while (bottom > top && !rowHasInk(bottom)) bottom--;
  let left = 0;
  while (left < width && !columnHasInk(left, top, bottom)) left++;
  let right = width - 1;
  while (right > left && !columnHasInk(right, top, bottom)) right--;

  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

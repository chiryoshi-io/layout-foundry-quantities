// Byte-level helpers for PNG and JPEG headers. Pure functions, no browser APIs, so they run in Node tests.
// PNG layout: 8-byte signature, then chunks of [length:4][type:4][data:length][crc:4], all big-endian.

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const METRES_PER_INCH = 0.0254;

export type ImageFormat = "png" | "jpeg" | "unknown";

export interface PngInfo {
  width: number;
  height: number;
  bitDepth: number;
  colourType: number;   // 0 grey, 2 RGB, 3 palette, 4 grey+alpha, 6 RGBA
  hasAlphaChannel: boolean; // true for colour types 4 and 6 (palette transparency uses tRNS and is not detected here)
  dpi: number | null;   // from pHYs when its unit is metres; null when missing or unit-less
}

interface Chunk {
  type: string;
  offset: number;       // index of the length field
  dataOffset: number;
  length: number;
  end: number;          // index just after the CRC
}

// CRC-32 (ISO 3309, polynomial 0xEDB88320), as PNG requires. The table is built once.
let crcTable: Uint32Array | null = null;
function getCrcTable(): Uint32Array {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  return crcTable;
}

export function crc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  return (crcUpdate(0xffffffff, bytes, start, end) ^ 0xffffffff) >>> 0;
}

// Runs the CRC over more bytes, so a chunk's type and data can be checked without joining them first.
function crcUpdate(crc: number, bytes: Uint8Array, start = 0, end = bytes.length): number {
  const table = getCrcTable();
  let c = crc;
  for (let i = start; i < end; i++) c = table[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return c;
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}

function writeUint32(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = (value >>> 24) & 0xff;
  bytes[offset + 1] = (value >>> 16) & 0xff;
  bytes[offset + 2] = (value >>> 8) & 0xff;
  bytes[offset + 3] = value & 0xff;
}

export function detectFormat(bytes: Uint8Array): ImageFormat {
  if (bytes.length >= 8 && PNG_SIGNATURE.every((value, i) => bytes[i] === value)) return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  return "unknown";
}

// Walk the chunk list. Stops at IEND. Throws on a truncated or non-PNG file.
function readChunks(bytes: Uint8Array): Chunk[] {
  if (detectFormat(bytes) !== "png") throw new Error("This file is not a PNG.");
  const chunks: Chunk[] = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = readUint32(bytes, offset);
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    const end = offset + 12 + length;
    if (end > bytes.length) throw new Error("The PNG file is incomplete.");
    chunks.push({ type, offset, dataOffset: offset + 8, length, end });
    if (type === "IEND") break;
    offset = end;
  }
  // IHDR must come first and hold exactly 13 bytes; a shorter one would make the size fields read past it.
  if (chunks[0]?.type !== "IHDR" || chunks[0].length !== 13) throw new Error("The PNG file has no header.");
  return chunks;
}

// Pixels per metre -> dots per inch, rounded to a whole number (11811 px/m -> 300 DPI).
export function pixelsPerMetreToDpi(pixelsPerMetre: number): number {
  return Math.round(pixelsPerMetre * METRES_PER_INCH);
}

export function dpiToPixelsPerMetre(dpi: number): number {
  return Math.round(dpi / METRES_PER_INCH);
}

export function readPngInfo(bytes: Uint8Array): PngInfo {
  const chunks = readChunks(bytes);
  const header = chunks[0];
  const h = header.dataOffset;
  const colourType = bytes[h + 9];
  let dpi: number | null = null;
  const phys = chunks.find((chunk) => chunk.type === "pHYs");
  if (phys && phys.length === 9) {
    const x = readUint32(bytes, phys.dataOffset);
    const y = readUint32(bytes, phys.dataOffset + 4);
    const unit = bytes[phys.dataOffset + 8];
    // Unit 1 = metre. Unit 0 only gives an aspect ratio, which says nothing about print size.
    // When x and y differ, use the lower one: it is the limiting resolution.
    if (unit === 1 && x > 0 && y > 0) dpi = pixelsPerMetreToDpi(Math.min(x, y));
  }
  return {
    width: readUint32(bytes, h),
    height: readUint32(bytes, h + 4),
    bitDepth: bytes[h + 8],
    colourType,
    hasAlphaChannel: colourType === 4 || colourType === 6,
    dpi,
  };
}

// Returns a new PNG with exactly one pHYs chunk (unit: metre) set to `dpi`.
// An existing pHYs is replaced; otherwise the chunk goes straight after IHDR, which is before IDAT as the spec requires.
export function writePngDpi(bytes: Uint8Array, dpi: number): Uint8Array<ArrayBuffer> {
  if (!Number.isFinite(dpi) || dpi <= 0) throw new Error("DPI must be a positive number.");
  const chunks = readChunks(bytes);
  const ppm = dpiToPixelsPerMetre(dpi);

  // Build the 21-byte chunk: length(4) + "pHYs"(4) + data(9) + crc(4).
  const phys = new Uint8Array(21);
  writeUint32(phys, 0, 9);
  phys.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  writeUint32(phys, 8, ppm);
  writeUint32(phys, 12, ppm);
  phys[16] = 1;
  writeUint32(phys, 17, crc32(phys, 4, 17)); // CRC covers type + data, not the length

  const kept = chunks.filter((chunk) => chunk.type !== "pHYs");
  const removedBytes = chunks.length === kept.length ? 0 : 21;
  const out = new Uint8Array(bytes.length - removedBytes + 21);
  out.set(bytes.subarray(0, 8), 0);
  let cursor = 8;
  for (const chunk of kept) {
    out.set(bytes.subarray(chunk.offset, chunk.end), cursor);
    cursor += chunk.end - chunk.offset;
    if (chunk.type === "IHDR") {
      out.set(phys, cursor);
      cursor += phys.length;
    }
  }
  // Any bytes after IEND (rare, but allowed by some encoders) are dropped; return the exact length used.
  return out.slice(0, cursor);
}

// One PNG chunk: length, type, data and CRC.
export function pngChunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(12 + data.length);
  writeUint32(out, 0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  writeUint32(out, 8 + data.length, crc32(out, 4, 8 + data.length)); // CRC covers type + data
  return out;
}

/**
 * The same bytes as pngChunk, as a Blob that holds `data` without joining it into a new array first.
 * The browser keeps Blob data in its own store, so the finished file does not build up in the
 * page's memory while it is written.
 */
function pngChunkBlob(type: string, data: Uint8Array<ArrayBuffer>): Blob {
  const head = new Uint8Array(8);
  writeUint32(head, 0, data.length);
  for (let i = 0; i < 4; i++) head[4 + i] = type.charCodeAt(i);
  const crc = new Uint8Array(4);
  writeUint32(crc, 0, (crcUpdate(crcUpdate(0xffffffff, head, 4, 8), data) ^ 0xffffffff) >>> 0); // CRC covers type + data
  return new Blob([head, data, crc]);
}

/**
 * A band of pixels for encodePngFromBands: `width × rows × 4` bytes of RGBA, or the number of rows
 * that are fully transparent. The number saves making and filling a buffer of zeros for empty rows.
 */
export type PngBand = Uint8Array | Uint8ClampedArray | number;

/**
 * Writes an 8-bit RGBA PNG from horizontal bands of pixels, top to bottom, without ever holding the
 * whole image. Each band is `width × rows × 4` bytes of straight (not premultiplied) RGBA, as
 * getImageData returns. Rows use PNG filter 0 and go through the platform's zlib (CompressionStream),
 * so a very tall print sheet needs only one band of memory plus the compressed file.
 * The pHYs chunk records `dpi`, so print software reads the right physical size.
 */
export async function encodePngFromBands(
  width: number,
  height: number,
  dpi: number,
  bands: AsyncIterable<PngBand>,
): Promise<Blob> {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error("Image size must be whole pixels, at least 1 × 1.");
  }
  const header = new Uint8Array(13);
  writeUint32(header, 0, width);
  writeUint32(header, 4, height);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const phys = new Uint8Array(9);
  writeUint32(phys, 0, dpiToPixelsPerMetre(dpi));
  writeUint32(phys, 4, dpiToPixelsPerMetre(dpi));
  phys[8] = 1; // unit: metre
  const parts: BlobPart[] = [new Uint8Array(PNG_SIGNATURE), pngChunk("IHDR", header), pngChunk("pHYs", phys)];

  // Compressed output becomes IDAT chunks as it arrives; the reader runs beside the writer.
  const zlib = new CompressionStream("deflate");
  const writer = zlib.writable.getWriter();
  const reading = (async () => {
    const reader = zlib.readable.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      if (value.length) parts.push(pngChunkBlob("IDAT", value));
    }
  })();

  const rowBytes = width * 4;
  // Fully transparent rows with their filter bytes are all zeros. One buffer of zeros is shared by
  // every empty band: it is never written to, so the compressor may read it at any time.
  let zeros = new Uint8Array(0);
  let rows = 0;
  try {
    for await (const band of bands) {
      let filtered: Uint8Array<ArrayBuffer>;
      let count: number;
      if (typeof band === "number") {
        if (!Number.isInteger(band) || band < 1) throw new Error("A band of pixels is not a whole number of rows.");
        count = band;
        const size = count * (rowBytes + 1);
        if (zeros.length < size) zeros = new Uint8Array(size);
        // The same bytes, in a chunk of the same size, as a band of zeros: the file does not change.
        filtered = zeros.subarray(0, size);
      } else {
        if (band.length % rowBytes !== 0) throw new Error("A band of pixels is not a whole number of rows.");
        count = band.length / rowBytes;
        // Each row starts with its filter type byte (0: none), then the row's pixels.
        // A new buffer per band: CompressionStream may still read a chunk after its write resolves.
        filtered = new Uint8Array(count * (rowBytes + 1));
        for (let row = 0; row < count; row++) filtered.set(band.subarray(row * rowBytes, (row + 1) * rowBytes), row * (rowBytes + 1) + 1);
      }
      rows += count;
      if (rows > height) throw new Error("More rows of pixels than the image height.");
      await writer.write(filtered);
    }
    if (rows !== height) throw new Error(`Expected ${height} rows of pixels, received ${rows}.`);
    await writer.close();
  } catch (error) {
    await writer.abort(error).catch(() => undefined);
    await reading.catch(() => undefined);
    throw error;
  }
  await reading;
  parts.push(pngChunk("IEND", new Uint8Array(0)));
  return new Blob(parts, { type: "image/png" });
}

/** The filter byte (0: none) written before every row by encodePngFromRgba. Never written to. */
const NO_FILTER = new Uint8Array(1);

/**
 * Writes a whole RGBA buffer (straight alpha) as an 8-bit RGBA PNG with a pHYs chunk at `dpi`. Used
 * for a cleaned copy of a design (clean-up.ts); the original file is never changed. Each row goes to
 * the compressor as a view of `rgba` after a shared filter byte, so no copy of the pixels is made:
 * the caller must not change `rgba` until this resolves.
 */
export async function encodePngFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  dpi: number,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error("Image size must be whole pixels, at least 1 × 1.");
  }
  if (rgba.length < width * height * 4) throw new Error("The pixel buffer is smaller than width × height × 4.");
  const header = new Uint8Array(13);
  writeUint32(header, 0, width);
  writeUint32(header, 4, height);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const phys = new Uint8Array(9);
  writeUint32(phys, 0, dpiToPixelsPerMetre(dpi));
  writeUint32(phys, 4, dpiToPixelsPerMetre(dpi));
  phys[8] = 1; // unit: metre
  const parts: BlobPart[] = [new Uint8Array(PNG_SIGNATURE), pngChunk("IHDR", header), pngChunk("pHYs", phys)];
  const zlib = new CompressionStream("deflate");
  const writer = zlib.writable.getWriter();
  const reading = (async () => {
    const reader = zlib.readable.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      if (value.length) parts.push(pngChunkBlob("IDAT", value));
    }
  })();
  const rowBytes = width * 4;
  try {
    for (let y = 0; y < height; y++) {
      // Not awaited one by one: the stream queues the views, and the pixels stay unchanged until the end.
      // A failed write also fails close() below, which reports it.
      writer.write(NO_FILTER).catch(() => undefined);
      writer.write(rgba.subarray(y * rowBytes, (y + 1) * rowBytes) as Uint8Array<ArrayBuffer>).catch(() => undefined);
      if (y % 256 === 255) await writer.ready;
    }
    await writer.close();
  } catch (error) {
    await writer.abort(error).catch(() => undefined);
    await reading.catch(() => undefined);
    throw error;
  }
  await reading;
  parts.push(pngChunk("IEND", new Uint8Array(0)));
  return new Uint8Array(await new Blob(parts, { type: "image/png" }).arrayBuffer());
}

// JPEG: read the JFIF APP0 density, if present. Returns null when the file does not state DPI.
export function readJpegDpi(bytes: Uint8Array): number | null {
  if (detectFormat(bytes) !== "jpeg") return null;
  let offset = 2;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break; // start of scan or end of image
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (marker === 0xe0 && length >= 14 && String.fromCharCode(...bytes.subarray(offset + 4, offset + 9)) === "JFIF\0") {
      const units = bytes[offset + 11];
      const x = (bytes[offset + 12] << 8) | bytes[offset + 13];
      const y = (bytes[offset + 14] << 8) | bytes[offset + 15];
      if (x === 0 || y === 0) return null;
      if (units === 1) return Math.min(x, y);                       // dots per inch
      if (units === 2) return Math.round(Math.min(x, y) * 2.54);    // dots per cm
      return null;                                                   // aspect ratio only
    }
    offset += 2 + length;
  }
  return null;
}

// JPEG: read the pixel size from the first start-of-frame (SOFn) marker, without decoding the image.
// Returns null when the file ends before a frame header, so a damaged file can be refused before decoding.
export function readJpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (detectFormat(bytes) !== "jpeg") return null;
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1];
    if (marker === 0xff) { offset += 1; continue; }                      // fill byte before a marker
    if (marker === 0xd9 || marker === 0xda) return null;                 // end of image or start of scan: no frame seen
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { offset += 2; continue; } // markers with no length
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (length < 2) return null;
    // SOF0-SOF15, except DHT (C4), JPG (C8) and DAC (CC), which share the range.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (offset + 9 > bytes.length || length < 7) return null;
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += 2 + length;
  }
  return null;
}

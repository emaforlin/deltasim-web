// Copied from emaforlin/simracing-dash-editor@5dbe6d8 src/skin/lvglImage.ts. Change it there, then copy it.

// LVGL v9 binary image encoder (FR-8). Converts RGBA8888 pixels (what a browser
// <canvas> hands back) into the dash's `.bin`: a 12-byte lv_image_header_t
// followed by RGB565 pixel data (LV_COLOR_DEPTH 16). Pure TS, no DOM — the
// browser side (imageDecode.ts) produces the RGBA and calls this.
//
// Header layout (lv_image_header_t, 12 bytes; issue #1 / skin_assets.c):
//   [0]      magic  = 0x19
//   [1]      cf     = color format (RGB565 = 0x12, RGB565A8 = 0x14)
//   [2..3]   flags  = 0
//   [4..5]   w      (uint16 LE)
//   [6..7]   h      (uint16 LE)
//   [8..9]   stride (uint16 LE) = w * 2
//   [10..11] reserved = 0
//
// Opaque images are RGB565, little-endian, no swap — pinned byte-for-byte
// against LVGLImage.py (tests/lvglImage.test.ts). An image with any alpha < 255
// is RGB565A8: the same RGB565 plane, then a w*h plane of 8-bit alpha. Dropping
// the alpha would turn transparent pixels opaque black, hiding whatever sits
// underneath (e.g. a mask icon laid over an indicator).

export const LV_IMAGE_MAGIC = 0x19;
/** LV_COLOR_FORMAT_RGB565 in LVGL v9. */
export const LV_COLOR_FORMAT_RGB565 = 0x12;
/** LV_COLOR_FORMAT_RGB565A8 in LVGL v9: RGB565 plane + 8-bit alpha plane. */
export const LV_COLOR_FORMAT_RGB565A8 = 0x14;
const HEADER_SIZE = 12;

export interface EncodeOpts {
  /** Emit each RGB565 pixel big-endian (LV_COLOR_16_SWAP). Default false. */
  swap16?: boolean;
}

/** Pack 8-bit R,G,B into a 16-bit RGB565 value. */
export function rgb565(r: number, g: number, b: number): number {
  return ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3);
}

/**
 * Encode RGBA8888 pixels (row-major, 4 bytes/pixel) as an LVGL v9 `.bin`:
 * RGB565 when every pixel is opaque, else RGB565A8 (alpha kept). Throws on bad
 * dimensions or a short buffer.
 */
export function encodeLvglImage(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  opts: EncodeOpts = {},
): Uint8Array {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error(`invalid image dimensions ${width}x${height}`);
  }
  const pxCount = width * height;
  if (rgba.length < pxCount * 4) {
    throw new Error(`rgba too short: ${rgba.length} < ${pxCount * 4}`);
  }

  let hasAlpha = false;
  for (let i = 0; i < pxCount && !hasAlpha; i++) hasAlpha = rgba[i * 4 + 3] !== 255;

  const stride = width * 2;
  const out = new Uint8Array(
    HEADER_SIZE + stride * height + (hasAlpha ? pxCount : 0),
  );
  const view = new DataView(out.buffer);
  out[0] = LV_IMAGE_MAGIC;
  out[1] = hasAlpha ? LV_COLOR_FORMAT_RGB565A8 : LV_COLOR_FORMAT_RGB565;
  // flags (2-3) left 0
  view.setUint16(4, width, true);
  view.setUint16(6, height, true);
  view.setUint16(8, stride, true);
  // reserved (10-11) left 0

  const swap = opts.swap16 === true;
  let o = HEADER_SIZE;
  for (let i = 0; i < pxCount; i++) {
    const v = rgb565(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
    if (swap) {
      out[o++] = (v >> 8) & 0xff;
      out[o++] = v & 0xff;
    } else {
      out[o++] = v & 0xff;
      out[o++] = (v >> 8) & 0xff;
    }
  }
  if (hasAlpha) {
    for (let i = 0; i < pxCount; i++) out[o++] = rgba[i * 4 + 3];
  }
  return out;
}

// --- decoding (bundle import) ------------------------------------------------
//
// An imported bundle's images are already `.bin`s; to preview them the editor
// decodes them back to RGBA. Covers the color formats and compression an
// LVGL v9 skin realistically ships (LVGLImage.py output):
//   - cf RGB565 (0x12), RGB565A8 (0x14), RGB888 (0x0F), ARGB8888 (0x10),
//     XRGB8888 (0x11). Multi-byte pixels are little-endian (BGR(A) in memory).
//   - flags & LV_IMAGE_FLAGS_COMPRESSED (0x08): a 12-byte header (method in the
//     low 4 bits of a u32, compressed size, decompressed size) then the data,
//     RLE (method 1, lv_rle.c) or LZ4 block (method 2).

export const LV_COLOR_FORMAT_RGB888 = 0x0f;
export const LV_COLOR_FORMAT_ARGB8888 = 0x10;
export const LV_COLOR_FORMAT_XRGB8888 = 0x11;
const LV_IMAGE_FLAGS_COMPRESSED = 0x08;

/** Bytes per pixel of the main plane, per supported color format. */
const BPP: Record<number, number> = {
  [LV_COLOR_FORMAT_RGB565]: 2,
  [LV_COLOR_FORMAT_RGB565A8]: 2,
  [LV_COLOR_FORMAT_RGB888]: 3,
  [LV_COLOR_FORMAT_ARGB8888]: 4,
  [LV_COLOR_FORMAT_XRGB8888]: 4,
};

export interface DecodedLvglImage {
  width: number;
  height: number;
  /** Color format byte from the header. */
  cf: number;
  compressed: boolean;
  /** RGBA8888, row-major. */
  rgba: Uint8ClampedArray;
}

/** lv_rle_decompress: ctrl byte with bit 7 = literal run, else repeat count. */
export function rleDecompress(
  input: Uint8Array,
  outLen: number,
  blk: number,
): Uint8Array {
  const out = new Uint8Array(outLen);
  let ip = 0;
  let op = 0;
  while (ip < input.length && op < outLen) {
    const ctrl = input[ip++];
    if (ctrl & 0x80) {
      const n = (ctrl & 0x7f) * blk;
      out.set(input.subarray(ip, ip + n), op);
      ip += n;
      op += n;
    } else {
      const block = input.subarray(ip, ip + blk);
      ip += blk;
      for (let i = 0; i < ctrl; i++, op += blk) out.set(block, op);
    }
  }
  if (op !== outLen) throw new Error(`RLE: got ${op} of ${outLen} bytes`);
  return out;
}

/** LZ4 block-format decompression (no frame header). */
export function lz4Decompress(input: Uint8Array, outLen: number): Uint8Array {
  const out = new Uint8Array(outLen);
  let ip = 0;
  let op = 0;
  const readLen = (n: number) => {
    if (n !== 15) return n;
    let b;
    do {
      b = input[ip++];
      n += b;
    } while (b === 255);
    return n;
  };
  while (ip < input.length) {
    const token = input[ip++];
    const lit = readLen(token >> 4);
    out.set(input.subarray(ip, ip + lit), op);
    ip += lit;
    op += lit;
    if (ip >= input.length) break; // the last sequence has no match
    const offset = input[ip] | (input[ip + 1] << 8);
    ip += 2;
    if (offset === 0 || offset > op) throw new Error("LZ4: bad match offset");
    const len = readLen(token & 0x0f) + 4;
    for (let i = 0; i < len; i++, op++) out[op] = out[op - offset];
  }
  if (op !== outLen) throw new Error(`LZ4: got ${op} of ${outLen} bytes`);
  return out;
}

interface ParsedImage {
  cf: number;
  flags: number;
  width: number;
  height: number;
  stride: number;
  bpp: number;
  compressed: boolean;
  /** Pixel data after the header, decompressed. */
  data: Uint8Array;
}

/** Parse the header and return the (decompressed) pixel data. */
function readImage(bin: Uint8Array): ParsedImage {
  if (bin.length < HEADER_SIZE || bin[0] !== LV_IMAGE_MAGIC)
    throw new Error("not an LVGL v9 image (bad magic)");
  const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const cf = bin[1];
  const flags = view.getUint16(2, true);
  const width = view.getUint16(4, true);
  const height = view.getUint16(6, true);
  const stride = view.getUint16(8, true);
  const bpp = BPP[cf];
  if (!bpp) throw new Error(`unsupported color format 0x${cf.toString(16)}`);
  if (width === 0 || height === 0) throw new Error("empty image");

  const compressed = (flags & LV_IMAGE_FLAGS_COMPRESSED) !== 0;
  let data = bin.subarray(HEADER_SIZE);
  if (compressed) {
    const method = view.getUint32(HEADER_SIZE, true) & 0x0f;
    const csize = view.getUint32(HEADER_SIZE + 4, true);
    const dsize = view.getUint32(HEADER_SIZE + 8, true);
    const payload = bin.subarray(HEADER_SIZE + 12, HEADER_SIZE + 12 + csize);
    if (method === 1) data = rleDecompress(payload, dsize, bpp);
    else if (method === 2) data = lz4Decompress(payload, dsize);
    else throw new Error(`unsupported compression method ${method}`);
  }
  return { cf, flags, width, height, stride, bpp, compressed, data };
}

/**
 * The same image without compression: header flag cleared, pixel data
 * decompressed, every byte otherwise kept (lossless). The dash is built with
 * LV_USE_RLE and LV_USE_LZ4 off, so it can only draw uncompressed images.
 * Returns `bin` itself when it isn't compressed.
 */
export function decompressLvglImage(bin: Uint8Array): Uint8Array {
  const img = readImage(bin);
  if (!img.compressed) return bin;
  const out = new Uint8Array(HEADER_SIZE + img.data.length);
  out.set(bin.subarray(0, HEADER_SIZE));
  new DataView(out.buffer).setUint16(2, img.flags & ~LV_IMAGE_FLAGS_COMPRESSED, true);
  out.set(img.data, HEADER_SIZE);
  return out;
}

/** True when the image's header has the compressed flag set. */
export function isCompressedLvglImage(bin: Uint8Array): boolean {
  return bin.length >= 4 && ((bin[2] | (bin[3] << 8)) & LV_IMAGE_FLAGS_COMPRESSED) !== 0;
}

/** Decode an LVGL v9 `.bin` image to RGBA. Throws on anything unsupported. */
export function decodeLvglImage(bin: Uint8Array): DecodedLvglImage {
  const { cf, width, height, stride, bpp, compressed, data } = readImage(bin);
  const planeLen = stride * height;
  const alphaStride = cf === LV_COLOR_FORMAT_RGB565A8 ? stride / 2 : 0;
  const dataLen = planeLen + alphaStride * height;
  if (data.length < dataLen)
    throw new Error(`image data too short: ${data.length} < ${dataLen}`);

  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const s = y * stride + x * bpp;
      const d = (y * width + x) * 4;
      let r: number, g: number, b: number;
      let a = 255;
      if (bpp === 2) {
        const v = data[s] | (data[s + 1] << 8);
        // Expand 5/6 bits to 8 by replicating the high bits.
        r = ((v >> 11) << 3) | (v >> 13);
        g = (((v >> 5) & 0x3f) << 2) | ((v >> 9) & 0x03);
        b = ((v & 0x1f) << 3) | ((v >> 2) & 0x07);
        if (alphaStride) a = data[planeLen + y * alphaStride + x];
      } else {
        b = data[s];
        g = data[s + 1];
        r = data[s + 2];
        if (cf === LV_COLOR_FORMAT_ARGB8888) a = data[s + 3];
      }
      rgba[d] = r;
      rgba[d + 1] = g;
      rgba[d + 2] = b;
      rgba[d + 3] = a;
    }
  }
  return { width, height, cf, compressed, rgba };
}

// Copied from emaforlin/simracing-dash-editor@5dbe6d8 src/skin/binfont.ts. Change it there, then copy it.

// Parser for LVGL's binary font format (lv_font_conv `--format bin`), the file
// the dash loads with lv_binfont_create_from_buffer: line height, per-glyph
// advance, cmaps and kerning for layout, and the glyph bitmaps for drawing.
// The math mirrors LVGL v9 exactly so the editor matches the dash to the
// pixel:
//   - src/font/binfont_loader/lv_binfont_loader.c  (table layout)
//   - src/font/lv_font_fmt_txt.c                    (advance + kerning)
//   - src/font/lv_font.c                            (missing-glyph placeholder)
//
// Pure TS (no DOM), so it can be unit-tested against synthetic fonts.

import type { GlyphMetrics } from "./textLayout";

export interface BinFont extends GlyphMetrics {
  /** Pixels from the line bottom up to the baseline (`-descent`). */
  baseLine: number;
  /** The size the font was converted at (`head.font_size`), in px. */
  fontSize: number;
  /** Bits per pixel of the glyph bitmaps (1, 2, 4 or 8). */
  bpp: number;
  /**
   * The glyph LVGL draws for `letter`, or null when the font has none (LVGL
   * then draws its placeholder box). Throws for a font whose bitmaps are
   * compressed (`head.compression_id` != 0), which isn't supported yet:
   * check `bitmapsSupported` first.
   */
  glyphBitmap(letter: number): GlyphBitmap | null;
  bitmapsSupported: boolean;
}

/** One glyph's bitmap and placement, as lv_font_fmt_txt describes it. */
export interface GlyphBitmap {
  /** Offset from the pen x to the bitmap's left edge. */
  ofsX: number;
  /** Offset from the baseline up to the bitmap's bottom edge. */
  ofsY: number;
  boxW: number;
  boxH: number;
  /** Coverage 0..255 per pixel, row-major, boxW × boxH. */
  alpha: Uint8Array;
}

interface Cmap {
  rangeStart: number;
  rangeLength: number;
  glyphIdStart: number;
  /** 0 format0_full, 1 sparse_full, 2 format0_tiny, 3 sparse_tiny. */
  type: number;
  /** Code points relative to rangeStart (sparse formats), ascending. */
  unicodeList: number[];
  /** Glyph id offsets (full formats). */
  glyphIdOfs: number[];
}

const HEAD_SIZE = 40; // sizeof(font_header_bin_t)

export function parseBinFont(bytes: Uint8Array): BinFont {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u8 = (o: number) => dv.getUint8(o);
  const i8 = (o: number) => dv.getInt8(o);
  const u16 = (o: number) => dv.getUint16(o, true);
  const i16 = (o: number) => dv.getInt16(o, true);
  const u32 = (o: number) => dv.getUint32(o, true);

  // Every table starts with a u32 length (header included) and a 4-char tag.
  const table = (start: number, tag: string): number => {
    if (start + 8 > bytes.byteLength)
      throw new Error(`binfont: missing "${tag}" table`);
    const got = String.fromCharCode(...bytes.subarray(start + 4, start + 8));
    if (got !== tag)
      throw new Error(`binfont: expected "${tag}" table, got "${got}"`);
    return u32(start);
  };

  // --- head
  const headLen = table(0, "head");
  if (headLen < 8 + HEAD_SIZE) throw new Error("binfont: truncated header");
  const h = 8;
  const tablesCount = u16(h + 4);
  const fontSize = u16(h + 6);
  const ascent = u16(h + 8);
  const descent = i16(h + 10);
  const defaultAdvance = u16(h + 22);
  const kernScale = u16(h + 24);
  const locaFormat = u8(h + 26); // 0 = u16 offsets, 1 = u32
  const glyphIdFormat = u8(h + 27); // 0 = u8 ids, 1 = u16
  const advanceFormat = u8(h + 28); // 0 = integer px, 1 = 1/16 px
  const bpp = u8(h + 29);
  const xyBits = u8(h + 30);
  const whBits = u8(h + 31);
  const advanceBits = u8(h + 32);
  const compression = u8(h + 33);

  // --- cmap
  const cmapStart = headLen;
  const cmapLen = table(cmapStart, "cmap");
  const cmapCount = u32(cmapStart + 8);
  const cmaps: Cmap[] = [];
  for (let i = 0; i < cmapCount; i++) {
    const s = cmapStart + 12 + i * 16;
    const dataStart = cmapStart + u32(s);
    const count = u16(s + 12);
    const type = u8(s + 14);
    const c: Cmap = {
      rangeStart: u32(s + 4),
      rangeLength: u16(s + 8),
      glyphIdStart: u16(s + 10),
      type,
      unicodeList: [],
      glyphIdOfs: [],
    };
    if (type === 0) {
      for (let k = 0; k < count; k++) c.glyphIdOfs.push(u8(dataStart + k));
    } else if (type === 1 || type === 3) {
      for (let k = 0; k < count; k++)
        c.unicodeList.push(u16(dataStart + k * 2));
      if (type === 1) {
        const ofs = dataStart + count * 2;
        for (let k = 0; k < count; k++) c.glyphIdOfs.push(u16(ofs + k * 2));
      }
    }
    cmaps.push(c);
  }

  // --- loca
  const locaStart = cmapStart + cmapLen;
  const locaLen = table(locaStart, "loca");
  const glyphCount = u32(locaStart + 8);
  const offsets: number[] = [];
  for (let i = 0; i < glyphCount; i++) {
    offsets.push(
      locaFormat === 0
        ? u16(locaStart + 12 + i * 2)
        : u32(locaStart + 12 + i * 4),
    );
  }

  // --- glyf: each glyph is an MSB-first bit stream — advance, ofs_x, ofs_y,
  // box_w, box_h — immediately followed (not byte-aligned) by its bitmap.
  const glyfStart = locaStart + locaLen;
  const glyfLen = table(glyfStart, "glyf");
  const bits = (bitPos: number, n: number): number => {
    let v = 0;
    for (let b = 0; b < n; b++, bitPos++)
      v = (v << 1) | ((u8(bitPos >> 3) >> (7 - (bitPos & 7))) & 1);
    return v;
  };
  const signedBits = (bitPos: number, n: number): number => {
    const v = bits(bitPos, n);
    return n > 0 && v & (1 << (n - 1)) ? v - (1 << n) : v;
  };
  const adv16 = new Int32Array(glyphCount);
  const boxes = new Int32Array(glyphCount * 4); // ofsX, ofsY, boxW, boxH
  const bmpBit = new Float64Array(glyphCount); // bit position of the bitmap
  for (let i = 0; i < glyphCount; i++) {
    let p = (glyfStart + offsets[i]) * 8;
    let adv = defaultAdvance;
    if (advanceBits > 0) adv = bits(p, advanceBits);
    p += advanceBits;
    adv16[i] = advanceFormat === 0 ? adv * 16 : adv;
    boxes[i * 4] = signedBits(p, xyBits);
    boxes[i * 4 + 1] = signedBits(p + xyBits, xyBits);
    boxes[i * 4 + 2] = bits(p + 2 * xyBits, whBits);
    boxes[i * 4 + 3] = bits(p + 2 * xyBits + whBits, whBits);
    bmpBit[i] = p + 2 * xyBits + 2 * whBits;
  }

  // --- kern (optional: only present when the font declares a 4th table)
  let kern: ((left: number, right: number) => number) | null = null;
  if (tablesCount >= 4 && glyfStart + glyfLen + 8 <= bytes.byteLength) {
    const k = glyfStart + glyfLen;
    table(k, "kern");
    const format = u8(k + 8);
    if (format === 0) {
      // Sorted (left, right) glyph-id pairs, then one i8 value per pair.
      const entries = u32(k + 12);
      const idSize = glyphIdFormat === 0 ? 1 : 2;
      const ids = k + 16;
      const values = ids + idSize * 2 * entries;
      const pairs = new Map<number, number>();
      const id = (o: number) => (idSize === 1 ? u8(o) : u16(o));
      for (let e = 0; e < entries; e++) {
        const left = id(ids + e * 2 * idSize);
        const right = id(ids + e * 2 * idSize + idSize);
        pairs.set(left * 0x10000 + right, i8(values + e));
      }
      kern = (l, r) => pairs.get(l * 0x10000 + r) ?? 0;
    } else if (format === 3) {
      // Class kerning: glyph → left/right class, then a rows×cols value grid.
      const mapLen = u16(k + 12);
      const cols = u8(k + 15);
      const leftMap = k + 16;
      const rightMap = leftMap + mapLen;
      const values = rightMap + mapLen;
      kern = (l, r) => {
        if (l >= mapLen || r >= mapLen) return 0;
        const lc = u8(leftMap + l);
        const rc = u8(rightMap + r);
        if (lc === 0 || rc === 0) return 0;
        return i8(values + (lc - 1) * cols + (rc - 1));
      };
    }
  }

  const glyphId = (letter: number): number => {
    for (const c of cmaps) {
      const rcp = letter - c.rangeStart;
      if (rcp < 0 || rcp >= c.rangeLength) continue;
      if (c.type === 2) return c.glyphIdStart + rcp;
      if (c.type === 0) return c.glyphIdStart + (c.glyphIdOfs[rcp] ?? 0);
      const idx = bsearch(c.unicodeList, rcp);
      if (idx < 0) continue;
      return c.type === 3 ? c.glyphIdStart + idx : c.glyphIdStart + c.glyphIdOfs[idx];
    }
    return 0;
  };

  const lineHeight = ascent - descent;

  const glyphWidth = (letter: number, next: number): number => {
    if (letter === 0x0a || letter === 0) return 0;
    let isTab = false;
    if (letter === 0x09) {
      letter = 0x20;
      isTab = true;
    }
    const gid = glyphId(letter);
    if (gid === 0 || gid >= glyphCount) {
      // lv_font_get_glyph_dsc draws a placeholder box for missing printables.
      if (letter >= 0x20 && letter !== 0xf8ff && letter !== 0x200c)
        return (lineHeight >> 1) + 2;
      return 0;
    }
    let kv = 0;
    if (kern) {
      const gidNext = glyphId(next);
      if (gidNext) kv = (kern(gid, gidNext) * kernScale) >> 4;
    }
    let adv = adv16[gid];
    if (isTab) adv *= 2;
    adv += kv;
    return (adv + 8) >> 4;
  };

  // lv_font_fmt_txt's opa tables: spread each bpp's levels over 0..255.
  const levels = (1 << bpp) - 1;
  const glyphBitmap = (letter: number): GlyphBitmap | null => {
    if (compression !== 0)
      throw new Error(`binfont: compressed bitmaps (${compression}) not supported`);
    const gid = glyphId(letter === 0x09 ? 0x20 : letter);
    if (gid === 0 || gid >= glyphCount) return null;
    const [ofsX, ofsY, boxW, boxH] = boxes.subarray(gid * 4, gid * 4 + 4);
    const alpha = new Uint8Array(boxW * boxH);
    let p = bmpBit[gid];
    for (let k = 0; k < alpha.length; k++, p += bpp)
      alpha[k] = Math.round((bits(p, bpp) * 255) / levels);
    return { ofsX, ofsY, boxW, boxH, alpha };
  };

  return {
    lineHeight,
    baseLine: -descent,
    fontSize,
    bpp,
    glyphWidth,
    glyphBitmap,
    bitmapsSupported: compression === 0 && [1, 2, 4, 8].includes(bpp),
  };
}

function bsearch(list: number[], key: number): number {
  let lo = 0;
  let hi = list.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] === key) return mid;
    if (list[mid] < key) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

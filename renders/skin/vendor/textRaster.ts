// Copied from emaforlin/simracing-dash-editor@5dbe6d8 src/skin/textRaster.ts. Change it there, then copy it.

// Draws a laid-out label with its font's own glyph bitmaps, the way
// lv_draw_label does, so the canvas shows the dash's exact glyphs and not a web
// font's. Output is the label box as RGBA (straight alpha); the canvas then
// composites it over whatever is behind, applying the widget opacity.
//   - src/draw/lv_draw_label.c  (glyph placement on the baseline, text_opa)
//   - src/font/lv_font.c        (placeholder box for a missing glyph)
//
// Pure TS (no DOM).

import type { BinFont } from "./binfont";
import type { LabelLayout } from "./textLayout";

/** LV_OPA_MAX: at or above it LVGL treats an opacity as fully opaque. */
const OPA_MAX = 253;

/**
 * Rasterize `layout` (from layoutLabel with the same `font`) in color
 * `rgb` at text opacity `textOpa` (the #RRGGBBAA alpha). Returns boxW × boxH
 * RGBA pixels; anything outside the box is clipped, as on the dash.
 */
export function rasterizeLabel(
  layout: LabelLayout,
  font: BinFont,
  rgb: [number, number, number],
  textOpa: number,
): Uint8ClampedArray<ArrayBuffer> {
  const { boxW, boxH, lineHeight: lh } = layout;
  const out = new Uint8ClampedArray(boxW * boxH * 4);
  const opa = (a: number) => (textOpa >= OPA_MAX ? a : (a * textOpa) >> 8);

  // Glyphs of one label share a color, so overlapping (kerned) coverage
  // combines by max rather than by stacking alpha.
  const plot = (x: number, y: number, a: number) => {
    if (a === 0 || x < 0 || y < 0 || x >= boxW || y >= boxH) return;
    const i = (y * boxW + x) * 4;
    if (a <= out[i + 3]) return;
    out[i] = rgb[0];
    out[i + 1] = rgb[1];
    out[i + 2] = rgb[2];
    out[i + 3] = a;
  };

  for (const line of layout.lines) {
    for (const g of line.glyphs) {
      const cp = g.ch.codePointAt(0)!;
      const penX = line.x + g.x;
      const bm = font.glyphBitmap(cp);
      if (!bm) {
        // LV_USE_FONT_PLACEHOLDER: a line_height/2 × line_height outline.
        if (cp < 0x20 || cp === 0xf8ff || cp === 0x200c) continue;
        const w = lh >> 1;
        for (let x = 0; x < w; x++) {
          plot(penX + x, line.y, opa(255));
          plot(penX + x, line.y + lh - 1, opa(255));
        }
        for (let y = 0; y < lh; y++) {
          plot(penX, line.y + y, opa(255));
          plot(penX + w - 1, line.y + y, opa(255));
        }
        continue;
      }
      // Bitmap bottom sits ofsY above the baseline, which is base_line up
      // from the bottom of the line.
      const x0 = penX + bm.ofsX;
      const y0 = line.y + (lh - font.baseLine) - bm.boxH - bm.ofsY;
      for (let y = 0; y < bm.boxH; y++)
        for (let x = 0; x < bm.boxW; x++)
          plot(x0 + x, y0 + y, opa(bm.alpha[y * bm.boxW + x]));
    }
  }
  return out;
}

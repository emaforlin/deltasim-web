// Copied from emaforlin/simracing-dash-editor@5dbe6d8 src/skin/textLayout.ts. Change it there, then copy it.

// Label text layout, ported from LVGL v9 so the editor's box matches the dash:
//   - src/misc/lv_text.c         lv_text_get_next_word / _next_line / _get_size
//   - src/draw/lv_draw_label.c   per-line horizontal alignment
//   - src/widgets/label          LV_SIZE_CONTENT sizing, LV_LABEL_LONG_WRAP
//
// The label's contract (as the dash builds it):
//   - text is top-aligned; there is no vertical centering;
//   - w = 0 → the box fits the text (no wrapping), so `align` has no effect;
//   - w fixed, h = 0 → wraps at w and the height grows;
//   - w and h fixed → wraps at w, the overflow is clipped;
//   - line_space = letter_space = 0, so height = lines × line_height.
//
// Pure TS (no DOM): metrics come in through GlyphMetrics.

import type { TextAlign } from "./types";

/** What layout needs from a font, in integer pixels. */
export interface GlyphMetrics {
  lineHeight: number;
  /** Pixels from the line bottom up to the baseline, when known. */
  baseLine?: number;
  /** Advance of `letter` when followed by `next` (kerning applied). */
  glyphWidth(letter: number, next: number): number;
}

/** LV_COORD_MAX: the "unbounded" width used for content-sized labels. */
const COORD_MAX = (1 << 29) - 1;

/** LV_TXT_BREAK_CHARS (lv_conf default). */
const BREAK_CHARS = new Set(Array.from(" ,.;:-_)]}", (c) => c.codePointAt(0)!));
const NL = 0x0a;
const CR = 0x0d;

const isBreak = (c: number) => c === NL || c === CR || BREAK_CHARS.has(c);

/**
 * lv_text_get_next_word: length of the word at `start` and its width. A break
 * char ends a word and is its own one-char word. A word that doesn't fit is
 * cut where it overflows only when `force` (it opens the line); otherwise it
 * returns 0 so it moves to the next line.
 */
function nextWord(
  cps: number[],
  start: number,
  m: GlyphMetrics,
  maxWidth: number,
  force: boolean,
): [len: number, width: number] {
  let curW = 0;
  let wordLen = 0;
  let wordW = 0;
  let breakIndex = -1;
  let i = start;
  for (; i < cps.length; i++) {
    const letter = cps[i];
    wordLen++;
    curW += m.glyphWidth(letter, cps[i + 1] ?? 0);
    if (breakIndex < 0 && curW > maxWidth) breakIndex = i;
    if (isBreak(letter)) {
      if (i === start && breakIndex < 0) wordW = curW;
      wordLen--;
      break;
    }
    if (breakIndex < 0) wordW = curW;
  }
  if (breakIndex < 0) {
    if (wordLen === 0 || (cps[i] === CR && cps[i + 1] === NL)) i++;
    return [i - start, wordW];
  }
  if (force) return [breakIndex - start, wordW];
  return [0, 0];
}

/** lv_text_get_next_line: index one past the end of the line at `start`. */
function nextLine(
  cps: number[],
  start: number,
  m: GlyphMetrics,
  maxWidth: number,
): number {
  let remaining = maxWidth;
  let i = start;
  while (i < cps.length && remaining > 0) {
    const [len, w] = nextWord(cps, i, m, remaining, i === start);
    remaining -= w;
    if (len === 0) break;
    i += len;
    if (cps[start] === NL || cps[start] === CR) break;
    if (cps[i] === NL || cps[i] === CR) {
      i++; // the newline belongs to the line it ends
      break;
    }
  }
  return i === start ? i + 1 : i; // always step at least one char
}

/** lv_text_get_width over cps[a, b). Kerning peeks past `b`, as LVGL does. */
function rangeWidth(cps: number[], a: number, b: number, m: GlyphMetrics) {
  let w = 0;
  for (let i = a; i < b; i++) w += m.glyphWidth(cps[i], cps[i + 1] ?? 0);
  return w;
}

export interface LaidGlyph {
  ch: string;
  /** Offset from the line's x. */
  x: number;
}

export interface LaidLine {
  /** Left of the line within the box, after alignment (may be negative). */
  x: number;
  y: number;
  width: number;
  glyphs: LaidGlyph[];
}

export interface LabelLayout {
  lineHeight: number;
  /** lv_text_get_size of the text at the label's wrap width. */
  contentW: number;
  contentH: number;
  /** The label's on-screen box: the fixed w/h, or the content for 0. */
  boxW: number;
  boxH: number;
  lines: LaidLine[];
}

/** Lay out a label of stored size `w`×`h` (0 = size to content). */
export function layoutLabel(
  text: string,
  m: GlyphMetrics,
  w: number,
  h: number,
  align: TextAlign,
): LabelLayout {
  const cps = Array.from(text, (c) => c.codePointAt(0)!);
  const lh = m.lineHeight;
  const maxW = w > 0 ? w : COORD_MAX;

  const spans: { start: number; end: number; width: number }[] = [];
  for (let start = 0; start < cps.length; ) {
    const end = nextLine(cps, start, m, maxW);
    spans.push({ start, end, width: rangeWidth(cps, start, end, m) });
    start = end;
  }

  const contentW = spans.reduce((mx, s) => Math.max(mx, s.width), 0);
  let contentH = spans.length * lh;
  const last = cps[cps.length - 1];
  if (last === NL || last === CR) contentH += lh; // trailing newline adds a line
  if (contentH === 0) contentH = lh; // empty text is still one line tall

  const boxW = w > 0 ? w : contentW;
  const boxH = h > 0 ? h : contentH;

  const lines = spans.map((s, li): LaidLine => {
    // C integer division truncates toward zero, also for overflowing lines.
    const x =
      align === "center"
        ? Math.trunc((boxW - s.width) / 2)
        : align === "right"
          ? boxW - s.width
          : 0;
    const glyphs: LaidGlyph[] = [];
    let gx = 0;
    for (let i = s.start; i < s.end; i++) {
      const c = cps[i];
      if (c !== NL && c !== CR) glyphs.push({ ch: String.fromCodePoint(c), x: gx });
      gx += m.glyphWidth(c, cps[i + 1] ?? 0);
    }
    return { x, y: li * lh, width: s.width, glyphs };
  });

  return { lineHeight: lh, contentW, contentH, boxW, boxH, lines };
}

// Copied from emaforlin/simracing-dash-editor@5dbe6d8 src/skin/ledStrip.ts. Change it there, then copy it.

// led_strip logic, ported from the dash so the canvas lights the same LEDs:
//   - libs/render_engine/render_led_strip.c   fill order, rank, colors, blink
//   - libs/skin_engine/src/skin_builder.c     build_led_strip_widget (flex row)
//   - lvgl src/layouts/flex/lv_flex.c (9.5)   place_content, SPACE_EVENLY
// The dash computes in float32 and int32; `f` and `Math.trunc` keep the
// boundaries where the C puts them. Pure TS, no DOM.

import {
  LED_STRIP_MAX_LEDS,
  type Color,
  type LedStripFillMode,
  type LedStripWidget,
} from "./types";

const f = Math.fround;

const clampCount = (n: number) => Math.min(n, LED_STRIP_MAX_LEDS);

/** One step per LED left to right; one per outer pair outside in, the center
 *  of an odd count being a step of its own. */
export function stepsTotal(count: number, mode: LedStripFillMode): number {
  return mode === "outside_in" ? Math.trunc((count + 1) / 2) : count;
}

/** Steps lit: 0 at or below min_val, all at max_val and above. */
export function stepsLit(
  value: number,
  min: number,
  max: number,
  count: number,
  mode: LedStripFillMode,
): number {
  const total = stepsTotal(clampCount(count), mode);
  if (total === 0) return 0;
  if (!(f(max) > f(min))) return f(value) >= f(max) ? total : 0;
  const x = f(f(f(f(value) - f(min)) * total) / f(f(max) - f(min)));
  if (!(x > 0)) return 0;
  if (x >= total) return total;
  return Math.trunc(x);
}

/** The LED's place in the fill order: it is lit when its rank < steps lit. */
export function fillRank(
  index: number,
  count: number,
  mode: LedStripFillMode,
): number {
  if (mode === "outside_in") return Math.min(index, count - 1 - index);
  return index;
}

/** On for the first `on` ms of every `on + off` period. */
export function blinkOn(nowMs: number, on: number, off: number): boolean {
  const period = on + off;
  if (period === 0) return true;
  return nowMs % period < on;
}

/**
 * Each LED's lit color: `leds` when set (a short list repeats its last entry),
 * else the band of the value at the middle of the LED's fill step. null when
 * the strip has neither, which the dash never lights.
 */
export function resolveColors(
  w: Pick<
    LedStripWidget,
    "led_count" | "fill_mode" | "min_val" | "max_val" | "thresholds" | "leds"
  >,
): Color[] | null {
  const n = clampCount(w.led_count);
  if (w.leds.length > 0)
    return Array.from(
      { length: n },
      (_, i) => w.leds[Math.min(i, w.leds.length - 1)],
    );
  if (w.thresholds.length === 0) return null;

  const total = stepsTotal(n, w.fill_mode);
  const range = f(f(w.max_val) - f(w.min_val));
  return Array.from({ length: n }, (_, i) => {
    const rank = fillRank(i, n, w.fill_mode);
    const rankVal = f(f(w.min_val) + f(f(range * f(rank + 0.5)) / total));
    let color = w.thresholds[0].color;
    for (const band of w.thresholds)
      if (rankVal >= f(band.value)) color = band.color;
    return color;
  });
}

/** The row the dash's flex layout needs: `count` LEDs of `h` plus the gaps. */
export function ledContentWidth(h: number, count: number, gap: number): number {
  const size = h > 0 ? h : 10;
  return count * size + gap * Math.max(0, count - 1);
}

/**
 * LED diameter and each LED's x inside the strip, as LVGL lays out the
 * builder's flex row (SPACE_EVENLY, pad_column = gap, LEDs h × h). A single
 * LED is centered. Integer division truncates toward zero, as in C, so a row
 * wider than `w` overflows evenly on both sides.
 */
export function ledGeometry(
  w: number,
  h: number,
  count: number,
  gap: number,
): { size: number; xs: number[] } {
  const size = h > 0 ? h : 10;
  const free = w - ledContentWidth(h, count, gap);
  if (count <= 1) return { size, xs: count === 1 ? [Math.trunc(free / 2)] : [] };
  const extra = Math.trunc(free / (count + 1));
  return {
    size,
    xs: Array.from({ length: count }, (_, i) => extra + i * (size + gap + extra)),
  };
}

// Copied from emaforlin/simracing-dash-editor@5dbe6d8 src/skin/types.ts. Change it there, then copy it.

// The skin.json contract, as parsed by the dash firmware.
// Contract source: simracing_dash@bb1c489
//   - libs/skin_engine/src/skin_parser.c
//   - libs/skin_engine/include/skin_types.h
//   - libs/skin_engine/src/skin_color.c  (#RRGGBBAA)
//
// This module is PURE TypeScript: no DOM, no React. It is the single source of
// truth that the #95 golden-fixture sync test pins against, so it must stay
// unit-testable in isolation from the editor UI.

/** Fixed panel resolution. The editor is single-resolution by design (issue #1). */
export const CANVAS_W = 1024;
export const CANVAS_H = 600;

/** Hard limits mirrored from the parser (skin_types.h). */
export const SKIN_MAX_PAGES = 4; // SKIN_MAX_PAGES_DESC
export const SKIN_MAX_WIDGETS = 64; // SKIN_MAX_WIDGETS_DESC
/** A bar keeps at most 8 threshold bands; the parser drops the rest. */
export const BAR_MAX_THRESHOLDS = 8;
/** led_strip limits and blink defaults (render_led_strip.h). */
export const LED_STRIP_MAX_LEDS = 20;
export const LED_STRIP_MAX_THRESHOLDS = 8;
export const LED_STRIP_BLINK_MS_MIN = 50;
export const LED_STRIP_BLINK_MS_MAX = 5000;
export const LED_STRIP_BLINK_ON_MS_DEFAULT = 200;
export const LED_STRIP_BLINK_OFF_MS_DEFAULT = 225;

/** Max size of a single converted asset (image), post-encode. SKIN_ASSET_MAX_SIZE. */
export const SKIN_ASSET_MAX_SIZE = 2 * 1024 * 1024;
/** Largest image dimension the editor will encode (keeps assets sane). */
export const MAX_IMAGE_DIM = 1024;
/** Max total exported bundle size. Placeholder — #95 defines the real limit. */
export const SKIN_BUNDLE_MAX_SIZE = 8 * 1024 * 1024;

/** schema_version must be emitted as the integer 1. */
export const SCHEMA_VERSION = 1 as const;

/**
 * Colors are always the string `#RRGGBBAA` — exactly 8 hex digits with a
 * leading `#`. Anything else is rejected by the dash (skin_color.c).
 */
export type Color = string;
export const COLOR_RE = /^#[0-9A-Fa-f]{8}$/;

/** The six widget types the dash supports. */
export type WidgetType =
  | "label"
  | "rect"
  | "image"
  | "bar"
  | "indicator"
  | "led_strip";

/** All widget types in palette order — the runtime companion to {@link WidgetType}. */
export const WIDGET_TYPES: readonly WidgetType[] = [
  "label",
  "rect",
  "image",
  "bar",
  "indicator",
  "led_strip",
];

/** One `{value, color}` band of a `bar` or `led_strip` `thresholds` list. */
export type ThresholdColorBand = {
  value: number;
  color: Color;
};

/** Fields common to every widget. x/y/w/h are integer pixels (int16). */
export interface BaseWidget {
  /** Editor-only stable id (not serialized to skin.json). */
  id: string;
  type: WidgetType;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0..255, default 255. */
  opacity: number;
  binding: string | null;
}

/** `rect` - pure styling: no binding, no font, no asset. */
export interface RectWidget extends BaseWidget {
  type: "rect";
  bg_color: Color;
  border_color: Color;
  border_width: number;
  radius: number;
}

/** A `rect` whose fill switches between two colors: on a bit of a bitmask, or on a threshold. */
export interface IndicatorWidget extends BaseWidget {
  type: "indicator";
  bitmask: number | null;
  threshold: number | null;
  color_on: Color;
  color_off: Color;
  border_color: Color;
  border_width: number;
  radius: number;
}

/** `bar` - a bar filled in proportion to a telemetry value, its fill colored by bands. */
export interface BarWidget extends BaseWidget {
  type: "bar";
  min_val: number;
  max_val: number;
  bg_color: Color;
  thresholds: ThresholdColorBand[];
  direction: 0 | 1;
}

/** Horizontal text alignment. The dash supports left/center/right only. */
export type TextAlign = "left" | "center" | "right";

/** `label` - text with a chosen font (or the default) and color. */
export interface LabelWidget extends BaseWidget {
  type: "label";
  color: Color;
  align: TextAlign;
  content: string;
  /**
   * Font name, or null for the default font. Either a shipped-catalog name
   * (see fonts.ts) or a font imported with a bundle; both export as
   * `fonts/<name>.bin`.
   */
  font: string | null;
}

/** `image` - references a converted LVGL `.bin` by its bundle-relative path. */
export interface ImageWidget extends BaseWidget {
  type: "image";
  /** Relative path into the bundle, e.g. `assets/<name>.bin`. */
  src: string;
}

/** The order in which a `led_strip` lights its LEDs. */
export type LedStripFillMode = "outside_in" | "left_to_right";

/** A `led_strip` blink: the lit LEDs blink at or above `blink_above`. */
export interface LedStripBlink {
  blink_above: number;
  /** Milliseconds, LED_STRIP_BLINK_MS_MIN..LED_STRIP_BLINK_MS_MAX. */
  on_time: number;
  off_time: number;
  /** Color of the lit LEDs in the on phase; null blinks in their own color. */
  blink_color: Color | null;
}

/** `led_strip` - a row of round LEDs bound to one telemetry value. */
export interface LedStripWidget extends BaseWidget {
  type: "led_strip";
  min_val: number;
  max_val: number;
  led_count: number;
  gap: number;
  bg_color_off: Color;
  fill_mode: LedStripFillMode;
  thresholds: ThresholdColorBand[];
  /** One color per LED, left to right; a short list repeats its last entry. Empty = no `leds` key. */
  leds: Color[];
  /** `false` never blinks. */
  blink: false | LedStripBlink;
  /** Editor-only value the canvas previews the strip at (not serialized). */
  preview: number;
}

/**
 * The editor widget union. It grows as widget types land; keep it a
 * discriminated union on `type` so additions stay additive.
 */
export type Widget =
  | RectWidget
  | LabelWidget
  | ImageWidget
  | IndicatorWidget
  | BarWidget
  | LedStripWidget;

export interface Page {
  name: string;
  bg_color: Color;
  widgets: Widget[];
}

export interface SkinDoc {
  schema_version: typeof SCHEMA_VERSION;
  name: string;
  /** Always [1024, 600]. */
  resolution: [number, number];
  pages: Page[];
}

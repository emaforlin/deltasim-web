/**
 * Draws a page of a skin as the dash does: the same parser defaults, value
 * formats and text layout. The contract is simracing_dash
 * docs/architecture/skin-widgets.md; test/draw.test.ts compares the result with
 * a frame of the firmware's own engine.
 */
import { readFile } from 'node:fs/promises';
import type { SkinFiles } from './bundle';
import { bindingText, isBindingKey, textToNumber, type Telemetry } from './telemetry';
import { parseBinFont, type BinFont } from './vendor/binfont';
import { fillRank, ledGeometry, resolveColors, stepsLit } from './vendor/ledStrip';
import { decodeLvglImage } from './vendor/lvglImage';
import { layoutLabel } from './vendor/textLayout';
import { rasterizeLabel } from './vendor/textRaster';
import { LED_STRIP_MAX_LEDS, SKIN_MAX_PAGES, SKIN_MAX_WIDGETS } from './vendor/types';

export const SCREEN_W = 1024;
export const SCREEN_H = 600;

export interface Frame {
  width: number;
  height: number;
  /** RGB, 8 bits per channel. */
  pixels: Uint8ClampedArray;
}

type Json = Record<string, unknown>;
type Rgba = [r: number, g: number, b: number, a: number];
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const num = (o: Json, key: string, fallback: number) =>
  typeof o[key] === 'number' ? (o[key] as number) : fallback;
const int = (o: Json, key: string, fallback: number) => Math.trunc(num(o, key, fallback));
const str = (o: Json, key: string, fallback = '') =>
  typeof o[key] === 'string' ? (o[key] as string) : fallback;
const list = (o: Json, key: string) => (Array.isArray(o[key]) ? (o[key] as Json[]) : []);

/** skin_color.c: `#RRGGBBAA`, and red with alpha 0 for anything else. */
function parseColor(value: unknown): Rgba {
  if (typeof value !== 'string' || !/^#[0-9a-f]{8}$/i.test(value)) return [255, 0, 0, 0];
  const n = Number.parseInt(value.slice(1), 16);
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}
const color = (o: Json, key: string) => parseColor(o[key]);
const opaque = ([r, g, b]: Rgba): Rgba => [r, g, b, 255];

/** Coverage (0..1) of the pixel at (px, py) by a rounded rectangle. */
function roundedCoverage(px: number, py: number, { x, y, w, h }: Box, radius: number): number {
  const r = Math.min(radius, w / 2, h / 2);
  const qx = Math.abs(px + 0.5 - (x + w / 2)) - (w / 2 - r);
  const qy = Math.abs(py + 0.5 - (y + h / 2)) - (h / 2 - r);
  const distance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  return Math.min(1, Math.max(0, 0.5 - distance));
}

export async function drawSkin(
  skin: SkinFiles,
  data: Telemetry,
  pageIndex = 0,
  warn: (message: string) => void = () => {},
): Promise<Frame> {
  if (skin.json.schema_version !== 1) throw new Error('skin.json: schema_version must be 1');
  const pages = list(skin.json, 'pages').slice(0, SKIN_MAX_PAGES);
  const page = pages[pageIndex];
  if (!page) throw new Error(`skin.json: no page ${pageIndex}, it has ${pages.length}`);

  const pixels = new Uint8ClampedArray(SCREEN_W * SCREEN_H * 3);
  const blend = (x: number, y: number, [r, g, b]: Rgba | Uint8ClampedArray, alpha: number) => {
    if (alpha <= 0 || x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H) return;
    const i = (y * SCREEN_W + x) * 3;
    pixels[i] += (r - pixels[i]) * alpha;
    pixels[i + 1] += (g - pixels[i + 1]) * alpha;
    pixels[i + 2] += (b - pixels[i + 2]) * alpha;
  };

  /** A filled shape, or the ring of `border` pixels inside it. */
  const fill = (box: Box, rgba: Rgba, opacity: number, radius = 0, border = 0) => {
    const alpha = (rgba[3] / 255) * opacity;
    if (alpha === 0 || box.w <= 0 || box.h <= 0) return;
    const hole: Box = {
      x: box.x + border,
      y: box.y + border,
      w: box.w - 2 * border,
      h: box.h - 2 * border,
    };
    const hasHole = border > 0 && hole.w > 0 && hole.h > 0;
    for (let y = Math.max(0, box.y); y < Math.min(SCREEN_H, box.y + box.h); y++)
      for (let x = Math.max(0, box.x); x < Math.min(SCREEN_W, box.x + box.w); x++) {
        let coverage = roundedCoverage(x, y, box, radius);
        if (hasHole) coverage -= roundedCoverage(x, y, hole, Math.max(0, radius - border));
        blend(x, y, rgba, coverage * alpha);
      }
  };

  const image = (box: Box, rgba: Uint8ClampedArray, width: number, opacity: number) => {
    const height = rgba.length / 4 / width;
    for (let y = 0; y < Math.min(box.h, height); y++)
      for (let x = 0; x < Math.min(box.w, width); x++) {
        const i = (y * width + x) * 4;
        blend(box.x + x, box.y + y, rgba.subarray(i, i + 3), (rgba[i + 3] / 255) * opacity);
      }
  };

  const asset = (file: string) => {
    const bytes = skin.files.get(file);
    if (!bytes) throw new Error(`missing in the skin: ${file}`);
    return bytes;
  };
  const fonts = new Map<string, BinFont>();
  const font = async (file: string) => {
    let parsed = fonts.get(file);
    if (!parsed) {
      const bytes = file
        ? asset(file)
        : await readFile('renders/skin/vendor/lv_font_montserrat_14.bin');
      parsed = parseBinFont(bytes);
      fonts.set(file, parsed);
    }
    return parsed;
  };

  /** The text of the widget's binding, or null when the dash would show none. */
  const bound = (widget: Json) => {
    const key = str(widget, 'binding');
    if (!key) return null;
    if (!isBindingKey(key)) warn(`unknown binding "${key}": the dash leaves the widget static`);
    return bindingText(key, data);
  };

  fill({ x: 0, y: 0, w: SCREEN_W, h: SCREEN_H }, color(page, 'bg_color'), 1);

  for (const widget of list(page, 'widgets').slice(0, SKIN_MAX_WIDGETS)) {
    const box: Box = {
      x: int(widget, 'x', 0),
      y: int(widget, 'y', 0),
      w: int(widget, 'w', 0),
      h: int(widget, 'h', 0),
    };
    const opacity = int(widget, 'opacity', 255) / 255;

    switch (widget.type) {
      case 'rect':
      case 'indicator': {
        const radius = int(widget, 'radius', 0);
        let background = color(widget, 'bg_color');
        if (widget.type === 'indicator') {
          const value = textToNumber(bound(widget) ?? '');
          const mask = Math.max(0, int(widget, 'bitmask', 0)) & 255;
          const on = mask
            ? (Math.trunc(value) & mask) !== 0
            : value >= Math.fround(num(widget, 'threshold_on', 0));
          const lit = on && str(widget, 'binding') !== '';
          background = opaque(color(widget, lit ? 'color_on' : 'color_off'));
        }
        fill(box, background, opacity, radius);
        const border = int(widget, 'border_width', 0);
        if (border > 0) fill(box, color(widget, 'border_color'), opacity, radius, border);
        break;
      }

      case 'label': {
        const align = str(widget, 'align');
        const face = await font(str(widget, 'font'));
        const text = bound(widget) ?? str(widget, 'static_text', '---');
        const layout = layoutLabel(
          text,
          face,
          box.w,
          box.h,
          align === 'center' || align === 'right' ? align : 'left',
        );
        const [r, g, b, a] = color(widget, 'text_color');
        const drawn = rasterizeLabel(layout, face, [r, g, b], a);
        image({ ...box, w: layout.boxW, h: layout.boxH }, drawn, layout.boxW, opacity);
        break;
      }

      case 'image': {
        const src = str(widget, 'src');
        if (!src) break;
        const picture = decodeLvglImage(asset(src));
        const size = { w: box.w > 0 ? box.w : picture.width, h: box.h > 0 ? box.h : picture.height };
        // lv_image centres a picture in a widget of another size.
        const x = box.x + Math.trunc((size.w - picture.width) / 2);
        const y = box.y + Math.trunc((size.h - picture.height) / 2);
        image({ x, y, w: picture.width, h: picture.height }, picture.rgba, picture.width, opacity);
        break;
      }

      case 'bar': {
        const min = int(widget, 'min_val', 0);
        const max = int(widget, 'max_val', 100);
        const raw = textToNumber(bound(widget) ?? String(min));
        const value = Math.min(max, Math.max(min, Math.trunc(raw)));
        const share = max > min ? (value - min) / (max - min) : 0;
        const bands = list(widget, 'thresholds').slice(0, 8);
        let ink: Rgba = [33, 150, 243, 255]; // the LVGL theme's primary
        if (bands.length > 0) ink = opaque(color(bands[0], 'color'));
        for (const band of bands)
          if (raw >= num(band, 'value', 0)) ink = opaque(color(band, 'color'));

        fill(box, color(widget, 'bg_color'), opacity);
        const length = Math.trunc((box.w >= box.h ? box.w : box.h) * share);
        if (box.w >= box.h) fill({ ...box, w: length }, ink, opacity);
        else fill({ ...box, y: box.y + box.h - length, h: length }, ink, opacity);
        break;
      }

      case 'led_strip': {
        const colors = { min: num(widget, 'min_val', 0), max: num(widget, 'max_val', 100) };
        const ledCount = Math.min(LED_STRIP_MAX_LEDS, int(widget, 'led_count', 0));
        const mode = widget.fill_mode === 'left_to_right' ? 'left_to_right' : 'outside_in';
        const own = resolveColors({
          led_count: ledCount,
          fill_mode: mode,
          min_val: colors.min,
          max_val: colors.max,
          thresholds: list(widget, 'thresholds')
            .slice(0, 8)
            .map((t) => ({ value: num(t, 'value', 0), color: str(t, 'color') })),
          leds: (Array.isArray(widget.leds) ? widget.leds : []) as string[],
        });
        const text = bound(widget);
        const value = textToNumber(text ?? '');
        const lit =
          text === null || !own ? 0 : stepsLit(value, colors.min, colors.max, ledCount, mode);
        // Past blink_above the strip blinks: draw the half of the period it is lit.
        const blink = (widget.blink ?? {}) as Json;
        const blinks = widget.blink !== false && value >= num(blink, 'blink_above', colors.max);
        const { size, xs } = ledGeometry(box.w, box.h, ledCount, int(widget, 'gap', 0));
        xs.forEach((x, i) => {
          const on = own !== null && fillRank(i, ledCount, mode) < lit;
          let led = color(widget, 'bg_color_off');
          if (on) led = parseColor(blinks && blink.blink_color ? blink.blink_color : own[i]);
          fill({ x: box.x + x, y: box.y, w: size, h: size }, opaque(led), opacity, size / 2);
        });
        break;
      }

      default:
        warn(`unknown widget type "${String(widget.type)}": the dash skips it`);
    }
  }
  return { width: SCREEN_W, height: SCREEN_H, pixels };
}

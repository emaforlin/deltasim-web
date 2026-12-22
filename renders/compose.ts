/**
 * Puts a picture on the dash's screen in a shot.
 *
 * Light adds up, so a shot is split into layers that don't depend on the skin:
 * the scene with the screen off (`base`), how much of the screen each pixel sees
 * (`masks`) and how much light each zone of the screen throws on the rest
 * (`glow`). This file adds the screen back through the same camera.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

type Vec3 = [x: number, y: number, z: number];

/** shot.json. Lengths in mm; +X is the dash's left seen from the front, +Z its back. */
interface Shot {
  width: number;
  height: number;
  /** Strength of the halo around bright pixels. */
  bloom: number;
  camera: {
    position: Vec3;
    target: Vec3;
    /** Horizontal, in degrees. */
    fov: number;
    /** Lens radius: 0 keeps everything in focus. */
    aperture: number;
    /** Distance in focus along the camera's axis. */
    focus: number;
  };
  screen: { center: Vec3; size: [w: number, h: number]; brightness: number };
  /** `glow.webp` is a grid of maps, one per zone: equal columns, rows at these fractions. */
  glow: { columns: number; rows: number[]; max: number };
}

/** An sRGB picture for the screen. */
export interface Picture {
  width: number;
  height: number;
  /** RGB, 8 bits per channel. */
  pixels: Uint8Array | Uint8ClampedArray;
}

/** The site's --color-bg, and the lighter centre behind the dash. */
const BACKGROUND = ['#0E0F11', '#1A1C20'].map((hex) =>
  [1, 3, 5].map((i) => toLinear(Number.parseInt(hex.slice(i, i + 2), 16) / 255)),
);

function toLinear(v: number): number {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}
function toSrgb(v: number): number {
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(v, 1) ** (1 / 2.4) - 0.055;
}

/** Highlights roll off above 0.8 instead of clipping. `base` is stored after this curve. */
const shoulder = (v: number) => (v > 0.8 ? 0.8 + 0.2 * Math.tanh((v - 0.8) / 0.35) : v);
const unshoulder = (v: number) =>
  v > 0.8 ? 0.8 + 0.35 * Math.atanh(Math.min((v - 0.8) / 0.2, 0.998)) : v;

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i / 255));

/** A linear RGB image. */
class Image {
  readonly data: Float32Array;
  constructor(
    readonly width: number,
    readonly height: number,
    data?: Float32Array,
  ) {
    this.data = data ?? new Float32Array(width * height * 3);
  }

  /** Adds the bilinear sample at (x, y), in pixels, times `gain`, to `out[at..at+2]`. */
  addSample(x: number, y: number, gain: number, out: Float32Array | Float64Array, at: number) {
    const { width: w, height: h, data } = this;
    const fx = Math.min(w - 1, Math.max(0, x - 0.5));
    const fy = Math.min(h - 1, Math.max(0, y - 0.5));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const a = (y0 * w + x0) * 3;
    const b = x0 + 1 < w ? a + 3 : a;
    const down = y0 + 1 < h ? w * 3 : 0;
    const tx = fx - x0;
    const ty = fy - y0;
    for (let c = 0; c < 3; c++) {
      const top = data[a + c] * (1 - tx) + data[b + c] * tx;
      const bottom = data[a + down + c] * (1 - tx) + data[b + down + c] * tx;
      out[at + c] += (top * (1 - ty) + bottom * ty) * gain;
    }
  }

  /** Average of each `n`×`n` block. */
  shrink(n: number): Image {
    const out = new Image(Math.max(1, Math.floor(this.width / n)), Math.max(1, Math.floor(this.height / n)));
    for (let y = 0; y < out.height * n; y++)
      for (let x = 0; x < out.width * n; x++) {
        const from = (y * this.width + x) * 3;
        const to = (Math.floor(y / n) * out.width + Math.floor(x / n)) * 3;
        for (let c = 0; c < 3; c++) out.data[to + c] += this.data[from + c] / (n * n);
      }
    return out;
  }

  /** Gaussian blur; what is past the edges counts as the edge. */
  blur(sigma: number): Image {
    const radius = Math.ceil(sigma * 3);
    const kernel = Float32Array.from({ length: 2 * radius + 1 }, (_, i) =>
      Math.exp(-((i - radius) ** 2) / (2 * sigma * sigma)),
    );
    const total = kernel.reduce((a, b) => a + b);
    const pass = (src: Float32Array, n: number, step: number, lines: number, lineStep: number) => {
      const out = new Float32Array(src.length);
      for (let line = 0; line < lines; line++)
        for (let i = 0; i < n; i++)
          for (let k = -radius; k <= radius; k++) {
            const weight = kernel[k + radius] / total;
            const from = (line * lineStep + Math.min(n - 1, Math.max(0, i + k)) * step) * 3;
            const to = (line * lineStep + i * step) * 3;
            out[to] += src[from] * weight;
            out[to + 1] += src[from + 1] * weight;
            out[to + 2] += src[from + 2] * weight;
          }
      return out;
    };
    const { width: w, height: h } = this;
    return new Image(w, h, pass(pass(this.data, w, 1, h, w), h, w, w, 1));
  }
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};

/** For each pixel, where its rays land on the screen, in fractions from the top left. */
export function screenRays({ width, height, camera, screen }: Shot, samples: number) {
  const forward = unit(sub(camera.target, camera.position));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const focal = width / 2 / Math.tan((camera.fov * Math.PI) / 360);
  // Sunflower patterns: even cover of the lens, and of the pixel's area.
  const lens = Array.from({ length: samples }, (_, i) => {
    const r = camera.aperture * Math.sqrt((i + 0.5) / samples);
    return [r * Math.cos(i * 2.399963), r * Math.sin(i * 2.399963)];
  });
  const jitter = lens.map((_, i) => [((i + 0.5) / samples) % 1, (0.5 + i * 0.618034) % 1]);

  return (x: number, y: number, i: number, out: Float64Array) => {
    const px = x + jitter[i][0] - width / 2;
    const py = height / 2 - y - jitter[i][1];
    const [lx, ly] = lens[i];
    const scale = camera.aperture > 0 ? camera.focus / focal : 1;
    // From the point on the lens, to where this pixel is in focus.
    const ray = (k: 0 | 1 | 2) => {
      const from = right[k] * lx + up[k] * ly;
      return [from, (forward[k] * focal + right[k] * px + up[k] * py) * scale - from];
    };
    const [oz, dz] = ray(2);
    const t = (screen.center[2] - camera.position[2] - oz) / dz;
    const [ox, dx] = ray(0);
    const [oy, dy] = ray(1);
    out[0] = 0.5 - (camera.position[0] + ox + t * dx - screen.center[0]) / screen.size[0];
    out[1] = 0.5 - (camera.position[1] + oy + t * dy - screen.center[1]) / screen.size[1];
  };
}

/** The picture at 2×, 1×, 1/2×... so that a blurred pixel needs few samples. */
async function pyramid(picture: Picture, brightness: number): Promise<Image[]> {
  const width = Math.max(2048, picture.width);
  const height = Math.round((width * 600) / 1024);
  const { data } = await sharp(picture.pixels, {
    raw: { width: picture.width, height: picture.height, channels: 3 },
  })
    .resize(width, height, { fit: 'fill', kernel: 'cubic' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const levels = [new Image(width, height, Float32Array.from(data, (v) => LINEAR[v] * brightness))];
  while (levels[levels.length - 1].height > 16) levels.push(levels[levels.length - 1].shrink(2));
  return levels;
}

/** The mean colour of the picture in each glow zone. */
function zoneColors(picture: Image, { columns, rows }: Shot['glow']): number[][] {
  const zones: number[][] = [];
  for (let row = 0; row + 1 < rows.length; row++)
    for (let column = 0; column < columns; column++) {
      const [x0, x1] = [column, column + 1].map((c) => Math.round((c / columns) * picture.width));
      const [y0, y1] = [rows[row], rows[row + 1]].map((r) => Math.round(r * picture.height));
      const sum = [0, 0, 0];
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++)
          for (let c = 0; c < 3; c++) sum[c] += picture.data[(y * picture.width + x) * 3 + c];
      zones.push(sum.map((v) => v / ((x1 - x0) * (y1 - y0))));
    }
  return zones;
}

export interface Composed {
  width: number;
  height: number;
  channels: 3 | 4;
  pixels: Uint8ClampedArray;
}

/** Renders the shot in `dir` with `picture` on the screen; `transparent` leaves the background out. */
export async function compose(dir: string, picture: Picture, transparent = false): Promise<Composed> {
  const shot = JSON.parse(await readFile(path.join(dir, 'shot.json'), 'utf8')) as Shot;
  const { width: w, height: h } = shot;
  const raw = (file: string) =>
    sharp(path.join(dir, file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [base, masks, glow] = await Promise.all(['base.webp', 'masks.webp', 'glow.webp'].map(raw));

  const unshouldered = LINEAR.map(unshoulder);
  const light = new Image(w, h, Float32Array.from(base.data, (v) => unshouldered[v]));
  const levels = await pyramid(picture, shot.screen.brightness);

  // The screen itself.
  const blurred = shot.camera.aperture > 0;
  const samples = blurred ? 40 : 12;
  const rays = screenRays(shot, samples);
  const hits = new Float64Array(samples * 2);
  const hit = new Float64Array(2);
  const sum = new Float64Array(3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const seen = masks.data[(y * w + x) * 3 + 1] / 255;
      if (seen === 0) continue;
      let inside = 0;
      let minU = Infinity;
      let maxU = -Infinity;
      let minV = Infinity;
      let maxV = -Infinity;
      for (let i = 0; i < samples; i++) {
        rays(x, y, i, hit);
        const [u, v] = hit;
        minU = Math.min(minU, u);
        maxU = Math.max(maxU, u);
        minV = Math.min(minV, v);
        maxV = Math.max(maxV, v);
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        hits[inside * 2] = u;
        hits[inside * 2 + 1] = v;
        inside++;
      }
      if (inside === 0) {
        hits[0] = hit[0];
        hits[1] = hit[1];
        inside = 1;
      }
      // The level whose pixels are as big as the gap between samples.
      const area = (maxU - minU) * levels[0].width * (maxV - minV) * levels[0].height;
      const level = Math.min(levels.length - 1, Math.max(0, Math.log2(Math.sqrt(area / samples))));
      const low = Math.floor(level);
      const high = Math.min(levels.length - 1, low + 1);
      sum.fill(0);
      for (let i = 0; i < inside; i++)
        for (const [l, weight] of [
          [low, 1 - (level - low)],
          [high, level - low],
        ])
          if (weight > 0) {
            const image = levels[l];
            image.addSample(hits[i * 2] * image.width, hits[i * 2 + 1] * image.height, weight, sum, 0);
          }
      const at = (y * w + x) * 3;
      for (let c = 0; c < 3; c++) light.data[at + c] += (sum[c] / inside) * seen;
    }

  // Its light on everything else.
  const colors = zoneColors(levels[1], shot.glow);
  const mapW = glow.info.width / shot.glow.columns;
  const mapH = glow.info.height / (shot.glow.rows.length - 1);
  const lit = new Image(mapW, mapH);
  colors.forEach((color, zone) => {
    const left = (zone % shot.glow.columns) * mapW;
    const top = Math.floor(zone / shot.glow.columns) * mapH;
    for (let y = 0; y < mapH; y++)
      for (let x = 0; x < mapW; x++) {
        const stored = glow.data[((top + y) * glow.info.width + left + x) * 3] / 255;
        const strength = stored * stored * shot.glow.max;
        for (let c = 0; c < 3; c++) lit.data[(y * mapW + x) * 3 + c] += color[c] * strength;
      }
  });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      lit.addSample(((x + 0.5) / w) * mapW, ((y + 0.5) / h) * mapH, 1, light.data, (y * w + x) * 3);

  const pixels = new Uint8ClampedArray(w * h * (transparent ? 4 : 3));
  if (transparent) {
    for (let i = 0; i < w * h; i++) {
      const alpha = masks.data[i * 3] / 255;
      for (let c = 0; c < 3; c++)
        pixels[i * 4 + c] = alpha > 0 ? toSrgb(shoulder(light.data[i * 3 + c]) / alpha) * 255 : 0;
      pixels[i * 4 + 3] = masks.data[i * 3];
    }
    return { width: w, height: h, channels: 4, pixels };
  }

  // Halo around bright pixels, at a quarter of the size.
  const small = new Image(w, h, light.data.map((v) => Math.min(v, 2))).shrink(4);
  const halos = [5, 18, 55].map((sigma) => small.blur((sigma * w) / 1600 / 4));
  const halo = new Image(small.width, small.height);
  for (const { data } of halos) data.forEach((v, i) => (halo.data[i] += (v / halos.length) * shot.bloom));

  const out = new Float64Array(3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const clear = 1 - masks.data[i] / 255;
      const distance = Math.hypot((x / w - 0.5) / 0.62, (y / h - 0.48) / 0.62);
      const centre = Math.max(0, 1 - distance) ** 1.6;
      out.fill(0);
      halo.addSample((x + 0.5) / 4, (y + 0.5) / 4, 1, out, 0);
      for (let c = 0; c < 3; c++) {
        const behind = BACKGROUND[0][c] * (1 - centre) + BACKGROUND[1][c] * centre;
        const value = shoulder(light.data[i + c]) + out[c] + behind * clear;
        pixels[i + c] = toSrgb(value) * 255;
      }
    }
  return { width: w, height: h, channels: 3, pixels };
}

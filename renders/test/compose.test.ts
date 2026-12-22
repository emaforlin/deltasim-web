import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { compose, screenRays } from '../compose';

const shots = readdirSync('renders/shots').filter((shot) => shot !== 'og');

it.each(shots)('%s: the camera of shot.json is the one that rendered the layers', async (id) => {
  const shot = JSON.parse(await readFile(`renders/shots/${id}/shot.json`, 'utf8'));
  const masks = await sharp(`renders/shots/${id}/masks.webp`).raw().toBuffer();
  const rays = screenRays(shot, 1);
  const hit = new Float64Array(2);
  // How far past the screen's edge the lens blur reaches, as a fraction of the screen.
  const margin = shot.camera.aperture > 0 ? 0.05 : 0.002;
  let seen = 0;
  for (let y = 0; y < shot.height; y += 7)
    for (let x = 0; x < shot.width; x += 7) {
      const screen = masks[(y * shot.width + x) * 3 + 1];
      if (screen < 8) continue;
      seen++;
      rays(x, y, 0, hit);
      expect(Math.min(hit[0], hit[1])).toBeGreaterThan(-margin);
      expect(Math.max(hit[0], hit[1])).toBeLessThan(1 + margin);
    }
  expect(seen).toBeGreaterThan(1000);
});

it('puts the picture on the screen, the right way round', async () => {
  // Red top left, green top right, blue below.
  const pixels = new Uint8Array(1024 * 600 * 3);
  for (let i = 0; i < 1024 * 600; i++)
    pixels[i * 3 + (i >= 1024 * 300 ? 2 : i % 1024 < 512 ? 0 : 1)] = 200;
  const image = await compose('renders/shots/front', { width: 1024, height: 600, pixels });
  const at = (x: number, y: number) => {
    const i = (y * image.width + x) * image.channels;
    const rgb = [...image.pixels.subarray(i, i + 3)];
    return rgb.indexOf(Math.max(...rgb));
  };
  expect([at(900, 500), at(1660, 500), at(1280, 950)]).toEqual([0, 1, 2]);
}, 60_000);

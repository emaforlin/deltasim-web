import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { loadSkin } from '../skin/bundle';
import { drawSkin } from '../skin/draw';
import type { Telemetry } from '../skin/telemetry';

const data = JSON.parse(await readFile('renders/telemetry.json', 'utf8')) as Telemetry;

/**
 * The .png files are frames of the firmware's own skin engine (LVGL 9.5.0,
 * simracing_dash@20bc43c) built for Linux, with the values of telemetry.json.
 */
describe.each([
  ['the demo skin, from a folder', 'renders/skins/delta-demo', 'delta-demo.png'],
  ["every widget, from the editor's zip", 'renders/test/fixtures/widgets.zip', 'widgets.png'],
])('%s', (_, skin, reference) => {
  it('looks like it does on the dash', async () => {
    const frame = await drawSkin(await loadSkin(skin), data);
    const expected = await sharp(`renders/test/fixtures/${reference}`).removeAlpha().raw().toBuffer();
    // The dash shows RGB565, and its round edges are smoothed a little differently.
    let different = 0;
    for (let i = 0; i < expected.length; i++)
      if (Math.abs(expected[i] - frame.pixels[i]) > 16) different++;
    expect(frame.pixels.length).toBe(expected.length);
    expect(different / expected.length).toBeLessThan(0.001);
  });
});

it('changes with the telemetry', async () => {
  const skin = await loadSkin('renders/skins/delta-demo');
  const losing = await drawSkin(skin, { ...data, 'session.delta_time': 214 });
  const corner = (110 * losing.width + 340) * 3; // on the delta card, right of "DELTA"
  expect([...losing.pixels.subarray(corner, corner + 3)]).toEqual([0xff, 0x3d, 0x4a]);
});

it('says which file a skin lacks', async () => {
  const skin = await loadSkin('renders/skins/delta-demo');
  skin.files.delete('fonts/jbm_330.bin');
  await expect(drawSkin(skin, data)).rejects.toThrow('missing in the skin: fonts/jbm_330.bin');
});

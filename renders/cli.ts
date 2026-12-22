/**
 * npm run renders -- --skin <folder | .zip | .png> [options]
 *
 * Writes the product shots with that skin on the screen. See renders/README.md.
 */
import { mkdir, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp, { type Sharp } from 'sharp';
import { compose, type Picture } from './compose';
import { loadSkin } from './skin/bundle';
import { drawSkin, SCREEN_H, SCREEN_W } from './skin/draw';
import type { Telemetry } from './skin/telemetry';

const USAGE = `usage: npm run renders -- --skin <folder | .zip | .png> [options]

  --skin    a skin folder or the editor's .zip, or a screenshot of the dash (1024x600, or the same shape)
  --name    output folder, by default the skin's file name
  --shots   comma-separated, by default all of them
  --page    the skin's page, from 0
  --data    a JSON with telemetry values to change, with the keys of renders/telemetry.json
  --out     by default src/assets/renders`;

const SHOTS = 'renders/shots';
/** Where the cutout goes on og/background.png, 1200x630. */
const OG = { left: 508, top: 92, width: 670 };

async function readJson(file: string): Promise<Telemetry> {
  return JSON.parse(await readFile(file, 'utf8')) as Telemetry;
}

async function readScreen(source: string, page: number, data: Telemetry): Promise<Picture> {
  if (!/\.(png|jpe?g|webp)$/i.test(source))
    return drawSkin(await loadSkin(source), data, page, (message) => console.warn(`warning: ${message}`));

  const { data: pixels, info } = await sharp(source)
    .flatten({ background: '#000' })
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (Math.abs(info.width / info.height - SCREEN_W / SCREEN_H) > 0.01)
    throw new Error(`${source} is ${info.width}x${info.height}: the screen's shape is ${SCREEN_W}x${SCREEN_H}`);
  return { width: info.width, height: info.height, pixels };
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      skin: { type: 'string' },
      name: { type: 'string' },
      shots: { type: 'string' },
      page: { type: 'string', default: '0' },
      data: { type: 'string' },
      out: { type: 'string', default: 'src/assets/renders' },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help || !values.skin) {
    console.log(USAGE);
    process.exitCode = values.help ? 0 : 2;
    return;
  }

  const available = (await readdir(SHOTS)).sort();
  const shots = values.shots ? values.shots.split(',').map((s) => s.trim()) : available;
  const unknown = shots.filter((shot) => !available.includes(shot));
  if (unknown.length > 0)
    throw new Error(`unknown shot: ${unknown.join(', ')} (there are ${available.join(', ')})`);

  const name =
    values.name ??
    path
      .basename(path.resolve(values.skin))
      .replace(/\.\w+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
  const out = path.join(values.out, name);
  const data = {
    ...(await readJson('renders/telemetry.json')),
    ...(values.data ? await readJson(values.data) : {}),
  };
  const screen = await readScreen(values.skin, Number(values.page), data);
  await mkdir(out, { recursive: true });

  const write = async (file: string, image: Sharp) => {
    const info = await image.toFile(path.join(out, file));
    console.log(`${path.join(out, file)}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
  };

  await write(
    'screen.png',
    sharp(screen.pixels, { raw: { width: screen.width, height: screen.height, channels: 3 } }),
  );
  for (const shot of shots) {
    const cutout = shot === 'cutout' || shot === 'og';
    const { pixels, ...raw } = await compose(path.join(SHOTS, cutout ? 'cutout' : shot), screen, cutout);
    const image = sharp(pixels, { raw });
    if (shot === 'og') {
      const dash = await sharp(await image.png().toBuffer())
        .trim()
        .resize({ width: OG.width })
        .toBuffer();
      const card = sharp(path.join(SHOTS, 'og/background.png')).composite([
        { input: dash, left: OG.left, top: OG.top },
      ]);
      await write('og.jpg', card.flatten().jpeg({ quality: 90, chromaSubsampling: '4:4:4' }));
    } else if (shot === 'cutout') {
      const trimmed = await sharp(await image.png().toBuffer()).trim().toBuffer();
      await write('cutout.webp', sharp(trimmed).webp({ lossless: true }));
    } else {
      // Lossless: lossy WebP shifts the dark background, which has to match the page's.
      await write(`${shot}.webp`, image.webp({ lossless: true }));
    }
  }
}

main().catch((error: unknown) => {
  console.error(`renders: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

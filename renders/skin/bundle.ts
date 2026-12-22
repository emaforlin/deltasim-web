/**
 * A skin as files: the zip the skin editor exports, or a directory like the
 * dash's SD card (`skin.json`, `fonts/`, `assets/`).
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

export interface SkinFiles {
  /** Parsed skin.json, unchecked: draw.ts reads it with the dash's defaults. */
  json: Record<string, unknown>;
  /** Files by their path relative to skin.json, e.g. `fonts/inter_24.bin`. */
  files: Map<string, Uint8Array>;
}

export async function loadSkin(source: string): Promise<SkinFiles> {
  const all = (await stat(source)).isDirectory()
    ? await readDirectory(source)
    : readZip(await readFile(source));
  return pickSkin(all, source);
}

function pickSkin(all: Map<string, Uint8Array>, source: string): SkinFiles {
  const manifests = [...all.keys()].filter((f) => path.posix.basename(f) === 'skin.json');
  if (manifests.length !== 1)
    throw new Error(`${source}: expected one skin.json, found ${manifests.length}`);
  const root = manifests[0].slice(0, -'skin.json'.length);
  const files = new Map<string, Uint8Array>();
  for (const [name, bytes] of all)
    if (name.startsWith(root)) files.set(name.slice(root.length), bytes);
  return { json: JSON.parse(new TextDecoder().decode(files.get('skin.json'))), files };
}

async function readDirectory(dir: string): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    out.set(path.relative(dir, file).split(path.sep).join('/'), await readFile(file));
  }
  return out;
}

/** The entries of a zip, stored or deflated: all that the editor writes. */
export function readZip(zip: Buffer): Map<string, Uint8Array> {
  const END = 0x06054b50;
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== END) end--;
  if (end < 0) throw new Error('not a zip file');

  const out = new Map<string, Uint8Array>();
  let at = zip.readUInt32LE(end + 16);
  for (let i = zip.readUInt16LE(end + 10); i > 0; i--) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const name = zip.toString('utf8', at + 46, at + 46 + nameLength);
    const local = zip.readUInt32LE(at + 42);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + size);
    if (method !== 0 && method !== 8) throw new Error(`${name}: unsupported zip method ${method}`);
    if (!name.endsWith('/')) out.set(name, method === 8 ? inflateRawSync(data) : data);
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return out;
}

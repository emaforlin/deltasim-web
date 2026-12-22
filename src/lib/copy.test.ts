import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { byoh, downloads, downloadsPage, ecosystem, footer, repos } from '../content/landing';

// The brackets keep this file from matching its own search, and the issue's grep over src/.
const retired = /licen[c]ia|wait[l]ist|lista de [e]spera|turn[s]tile|be[t]a|\/ap[i]\/|#(final-)?sign[u]p/i;

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(astro|ts|mjs|css|md|json)$/.test(file))
  .map((file) => `src/${file}`);

describe('the copy of the open project', () => {
  it('finds the sources', () => {
    expect(sources).toContain('src/content/landing.ts');
  });

  it.each(sources)('%s has nothing left of the sale or the signup', (file) => {
    expect(readFileSync(file, 'utf8')).not.toMatch(retired);
  });

  it('has no unfinished text', () => {
    expect(readFileSync('src/content/landing.ts', 'utf8')).not.toMatch(/\[PENDIENTE|TODO/);
  });

  it('offers free, open firmware and the app with the editor inside', () => {
    const offer = [byoh.lead, ...byoh.columns.flatMap((column) => column.items)].join('\n');
    expect(offer).toContain('gratis y abierto');
    expect(offer).toMatch(/Delta Companion App, con el editor de skins adentro \(próximamente\)/);
  });

  it('sends the downloads to their page, and the firmware to the releases', () => {
    expect([downloads.href, footer.links.downloads.href]).toEqual(['/downloads', '/downloads']);
    expect(readdirSync('src/pages')).toContain('downloads.astro');
    const firmware = downloadsPage.items.find((item) => item.title === 'Firmware');
    expect(firmware?.links[0].href).toBe(`${repos.dash}/releases/`);
  });

  it('marks what does not exist yet', () => {
    const soon = ecosystem.items.filter((item) => item.soon).map((item) => item.title);
    expect(soon).toEqual(['Delta Companion App', 'Editor de skins', 'Actualizaciones']);
    const app = downloadsPage.items.find((item) => item.title === 'Delta Companion App');
    expect(app).toMatchObject({ status: 'Próximamente', links: [] });
  });
});

// The sitemap that robots.txt points to. Static: Astro writes it to dist/sitemap.xml at build time.
import type { APIRoute } from 'astro';
import { comingSoon } from '../lib/flags';

/** Every page meant to be found. The 404 is left out on purpose. */
const pages = ['/', '/downloads', '/board', '/privacidad'];

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://delta.e22labs.com');
  // With the "Próximamente" flag on every page is noindex, so there is nothing to list.
  const urls = comingSoon ? [] : pages.map((path) => new URL(path, base).href);
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>${url}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

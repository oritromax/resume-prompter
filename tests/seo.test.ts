import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('..', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const SITE = 'https://resume.mentorship.bd/';

const meta = (attr: 'name' | 'property', key: string) =>
  html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1];

describe('SEO and social sharing', () => {
  it('has a title, description and canonical URL', () => {
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? '';
    expect(title.length).toBeGreaterThan(20);
    expect(title.length).toBeLessThanOrEqual(70);
    const desc = meta('name', 'description') ?? '';
    expect(desc.length).toBeGreaterThan(80);
    expect(desc.length).toBeLessThanOrEqual(300);
    expect(html).toContain(`<link rel="canonical" href="${SITE}">`);
  });

  it('has complete Open Graph tags with an absolute image URL', () => {
    for (const k of ['og:type', 'og:site_name', 'og:url', 'og:title', 'og:description', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt']) {
      expect(meta('property', k), k).toBeTruthy();
    }
    expect(meta('property', 'og:url')).toBe(SITE);
    expect(meta('property', 'og:image')).toMatch(/^https:\/\//);
  });

  it('has a large Twitter card', () => {
    expect(meta('name', 'twitter:card')).toBe('summary_large_image');
    expect(meta('name', 'twitter:image')).toBe(meta('property', 'og:image'));
  });

  it('ships a 1200×630 share image matching the declared size', () => {
    const png = readFileSync(new URL('public/og-image.png', root));
    expect(png.readUInt32BE(16)).toBe(Number(meta('property', 'og:image:width')));
    expect(png.readUInt32BE(20)).toBe(Number(meta('property', 'og:image:height')));
    expect(png.length).toBeLessThan(1_000_000);
  });

  it('has valid structured data', () => {
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    expect(ld['@type']).toBe('WebApplication');
    expect(ld.url).toBe(SITE);
    expect(ld.publisher.url).toBe('https://mentorship.bd/');
  });

  it('has crawlable content with exactly one h1 before JavaScript runs', () => {
    const body = html.split('<body>')[1];
    expect(body.match(/<h1[\s>]/g)?.length).toBe(1);
  });

  it('points robots.txt at the sitemap', () => {
    expect(readFileSync(new URL('public/robots.txt', root), 'utf8')).toContain(`Sitemap: ${SITE}sitemap.xml`);
    expect(readFileSync(new URL('public/sitemap.xml', root), 'utf8')).toContain(`<loc>${SITE}</loc>`);
  });

  it('loads visitor analytics and allows only that host in the CSP', () => {
    const src = html.match(/<script src="(https:\/\/[^"]+)" defer><\/script>/)?.[1] ?? '';
    const host = new URL(src).origin;
    expect(src).toContain('siteId=');
    const headers = readFileSync(new URL('public/_headers', root), 'utf8');
    expect(headers).toContain(`script-src 'self' ${host};`);
    expect(headers).toContain(`connect-src ${host};`);
  });
});

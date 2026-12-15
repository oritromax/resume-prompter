// Renders the social share image and app icons into public/.
// Needs Playwright with a Chromium build available (not a project dependency). With a global install:
//   NODE_PATH=$(npm root -g) node scripts/make-social-images.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pub = (f) => path.join(root, 'public', f);

const browser = await chromium.launch();

// 1200×630 Open Graph / Twitter card
const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
await og.goto('file://' + path.join(root, 'scripts', 'social-card.html'));
await og.evaluate(() => document.fonts.ready);
await og.screenshot({ path: pub('og-image.png'), type: 'png' });

// Square icons: the logo on the brand canvas
const svg = readFileSync(pub('favicon.svg'), 'utf8');
for (const [file, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  const p = await browser.newPage({ viewport: { width: size, height: size }, colorScheme: 'light' });
  await p.setContent(`<body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:#F3F6F5">
    <div style="width:${Math.round(size * 0.62)}px;height:${Math.round(size * 0.62)}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`);
  await p.waitForLoadState('load');
  await p.screenshot({ path: pub(file), type: 'png' });
}

await browser.close();
console.log('wrote public/og-image.png, apple-touch-icon.png, icon-192.png, icon-512.png');

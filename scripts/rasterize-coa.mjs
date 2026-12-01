// One-off build helper: renders coat-of-arms SVGs (public domain, Wikimedia Commons)
// to transparent PNGs at a fixed size using the local Edge browser.
// Usage: node scripts/rasterize-coa.mjs <in.svg> <out.png> [size]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [, , input, output, size = '600'] = process.argv;
const svg = fs.readFileSync(input, 'utf8');
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: +size, height: +size } });
await p.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;display:grid;place-items:center">${svg.replace(/<\?xml[^>]*>/, '').replace(/<!DOCTYPE[^>]*>/i, '')}</div><style>svg{max-width:100%;max-height:100%;width:auto;height:${size}px}</style></body></html>`);
await p.locator('div').first().screenshot({ path: output, omitBackground: true });
await b.close();

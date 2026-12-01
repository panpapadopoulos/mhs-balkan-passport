// Screenshots of the club homepage at phone and desktop sizes, scrolling
// through so the fade-in sections are captured as visitors see them.
import { chromium } from 'playwright-core';
const URL = process.env.URL ?? 'http://localhost:5173/';
const out = 'e2e/screenshots';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const errors = [];
for (const [name, viewport] of [['home-mobile', { width: 390, height: 844 }], ['home-desktop', { width: 1440, height: 900 }]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: name === 'home-mobile' ? 2 : 1 });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(URL);
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= h; y += 300) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await page.close();
}
console.log('errors:', errors);
await browser.close();

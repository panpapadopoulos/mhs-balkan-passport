// Checks that failed sends back off instead of hammering the scoring script.
// Blocks every request to script.google.com and counts attempts over 20 s.
// Needs a dev server whose VITE_APPS_SCRIPT_URL points at script.google.com
// (e.g. .env.local). Nothing reaches the real Sheet: all requests are aborted.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const APP = process.env.URL ?? 'http://localhost:5173/passport/';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
let attempts = 0;
await ctx.route('**/script.google.com/**', (r) => {
  attempts++;
  return r.abort();
});
const page = await ctx.newPage();
await page.goto(APP);
await page.getByRole('button', { name: 'OPEN YOUR PASSPORT' }).click();
await page.getByLabel('Your first name').fill('Retry');
await page.getByLabel('Group name').fill('Retry Test');
await page.getByRole('button', { name: 'ISSUE MY PASSPORT' }).click();
await page.goto(APP + '#/page/greek');
await page.locator('#ch-1-a').fill('Issuing visas');
await page.locator('#ch-1-b').fill('Helping citizens');
await page.getByRole('button', { name: 'Mark challenge 1 complete' }).click();
await page.waitForTimeout(20_000);
console.log(`requests in 20 s while the sheet is unreachable: ${attempts}`);
// Backoff 4 s, 12 s, ... allows only a handful of tries in 20 s.
assert.ok(attempts > 0 && attempts <= 8, `expected a few attempts with backoff, got ${attempts}`);
await page.getByText(/Waiting to send/).first().waitFor();
console.log('Backoff check passed: answer is kept and shown as waiting to send.');
await browser.close();

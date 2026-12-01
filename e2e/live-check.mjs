// Smoke test against the REAL Apps Script backend configured in .env.local.
// Writes one test row to the Sheet (group "TEST - delete me"). Delete it afterwards.
// Run with the dev server up: node e2e/live-check.mjs
import { chromium } from 'playwright-core';

const APP = process.env.URL ?? 'http://localhost:5173/passport/';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(APP);
await page.getByRole('button', { name: 'OPEN YOUR PASSPORT' }).click();
await page.getByLabel('Your first name').fill('Tester');
await page.getByLabel('Group name').fill('TEST - delete me');
await page.getByRole('button', { name: 'ISSUE MY PASSPORT' }).click();
await page.goto(APP + '#/page/greek');
await page.locator('#ch-1-a').fill('Issuing passports (test)');
await page.locator('#ch-1-b').fill('Helping citizens abroad (test)');
await page.getByRole('button', { name: 'Mark challenge 1 complete' }).click();
const t0 = Date.now();
await page.getByText('Sent to sponsors, waiting for review').first().waitFor({ timeout: 60000 });
console.log(`Challenge 1 reached the Sheet in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await page.goto(APP + '#/leaderboard');
await page.getByText(/under wraps|No approved points|TEST/).first().waitFor({ timeout: 30000 });
console.log('Results tab:', (await page.locator('main').innerText()).split('\n').slice(0, 4).join(' | '));
console.log('page errors:', errors);
await browser.close();

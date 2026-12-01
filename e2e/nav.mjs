// Navigation checks on a phone viewport (dev server on :5173).
// 1) The schedule is reachable before a passport is issued.
// 2) Switching tabs or pages always starts at the top.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const APP = process.env.URL ?? 'http://localhost:5173/passport/';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
// Keep this test local-only so it never writes to the real Sheet.
await ctx.route('**/script.google.com/**', (r) => r.abort());
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const scrollY = () => page.evaluate(() => Math.round(window.scrollY));

await page.goto(APP);
await page.getByRole('button', { name: 'OPEN YOUR PASSPORT' }).click();
await page.getByLabel('Passport cover').waitFor({ state: 'detached' });

console.log('• schedule before sign-up');
await page.getByRole('link', { name: 'See the schedule first' }).click();
await page.getByText('Lunch at Greek Islands').waitFor();
await page.getByText('Menu will be revised').first().waitFor();
await page.mouse.wheel(0, 2500);
await page.waitForTimeout(600); // let the wheel scroll finish before navigating
await page.getByRole('link', { name: /Back to issue my passport/ }).click();
await page.waitForTimeout(250);
await page.getByLabel('Your first name').waitFor();
assert.equal(await scrollY(), 0, 'sign-up opens at the top');

await page.getByLabel('Your first name').fill('Nav');
await page.getByLabel('Group name').fill('Nav Test');
await page.getByRole('button', { name: 'ISSUE MY PASSPORT' }).click();
await page.getByText('Your journey').waitFor();

console.log('• tabs open at the top');
const nav = page.getByRole('navigation', { name: 'Main' });
for (const tab of ['Schedule', 'Results', 'More', 'Passport', 'Schedule']) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(150);
  await nav.getByRole('link', { name: tab }).click();
  await page.waitForTimeout(250);
  assert.equal(await scrollY(), 0, `${tab} tab opens at the top`);
}

console.log('• passport pages open at the top');
await nav.getByRole('link', { name: 'Passport' }).click();
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.getByRole('link', { name: /^Balkan Cultural Challenge Any/ }).click();
await page.waitForTimeout(250);
assert.equal(await scrollY(), 0, 'category page opens at the top');
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.getByRole('link', { name: /Passport/ }).last().click();
await page.waitForTimeout(250);
assert.equal(await scrollY(), 0, 'next page opens at the top');

assert.deepEqual(errors, []);
console.log('Navigation checks passed.');
await browser.close();

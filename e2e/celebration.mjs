// Completing the last challenge shows the celebration once: confetti,
// certificate, download, close. Closing returns to the passport and it
// does not come back after a reload. Real Google Sheet requests are blocked.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const APP = process.env.URL ?? 'http://localhost:5173/passport/';
const out = 'e2e/screenshots';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
await ctx.route('**/script.google.com/**', (r) => r.abort());
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(APP);
// Start with eight of nine challenges already done, so the test only finishes the last one.
await page.evaluate(() => {
  sessionStorage.setItem('balkan-passport:opened', '1');
  const at = new Date().toISOString();
  const completed = {};
  for (const n of [1, 2, 3, 4, 6, 7, 8, 9]) completed[n] = at;
  localStorage.setItem(
    'balkan-passport:v1',
    JSON.stringify({
      version: 1,
      deviceId: 'celebration-test',
      team: { name: 'Olive Branches', code: '', student: 'Eleni', registeredAt: at },
      answers: {},
      completed,
      photo: { bytes: 1, width: 1, height: 1, savedAt: at },
      sync: {},
      review: {},
      stampsSeen: ['greek', 'serbian', 'christmas'],
    }),
  );
});
await page.goto(APP + '#/page/culture');
await page.reload();
await page.locator('#ch-10-a').fill('Orthodox Christmas traditions and circle dances');
await page.getByRole('button', { name: 'Mark challenge 10 complete' }).click();

const dialog = page.getByRole('dialog', { name: 'Passport complete!' });
await dialog.waitFor({ timeout: 5000 });
await page.waitForTimeout(700);
await page.screenshot({ path: `${out}/c1-celebration-confetti.png` });
await page.waitForTimeout(4500);
await page.screenshot({ path: `${out}/c2-celebration-settled.png` });
console.log('• celebration appears with the certificate');
await dialog.getByText('OFFICIAL BALKAN EXPLORER').waitFor();

const [dl] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Download certificate' }).click()]);
assert.match(dl.suggestedFilename(), /^Balkan-Explorer-Eleni\.png$/);
console.log('• download works:', dl.suggestedFilename());

await dialog.getByRole('button', { name: 'Close and go back to my passport' }).click();
await dialog.waitFor({ state: 'detached' });
await page.getByRole('heading', { name: 'Balkan Cultural Challenge' }).waitFor();
console.log('• X closes back to the passport');

await page.reload();
await page.waitForTimeout(2500);
assert.equal(await page.getByRole('dialog').count(), 0, 'celebration shows only once');
console.log('• does not reappear after reload');

assert.deepEqual(errors, []);
console.log('Celebration checks passed.');
await browser.close();

// Serves dist/ under /balkan-passport/ (like GitHub Pages), then completes the
// whole passport with the keyboard, downloads the certificate, and captures
// desktop + mobile screenshots. Run `npm run build` first.
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const SUB = '/balkan-passport/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http
  .createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!u.startsWith(SUB)) {
      res.statusCode = 404;
      return res.end('not found (outside subpath)');
    }
    let file = path.join('dist', u.slice(SUB.length) || 'index.html');
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) {
      res.statusCode = 404;
      return res.end('404');
    }
    res.setHeader('Content-Type', types[path.extname(file)] ?? 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  })
  .listen(4599);

const HOME = `http://localhost:4599${SUB}`;
const APP = `${HOME}passport/`;
const out = 'e2e/screenshots';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
// Never write test data to the real Google Sheet, even if .env.local is set.
await ctx.route('**/script.google.com/**', (r) => r.abort());
const page = await ctx.newPage();
const errors = [];
const missing = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('response', (r) => r.status() >= 400 && missing.push(r.url()));

await page.goto(APP);
// Club homepage at the root, linking to the passport.
await page.goto(HOME);
await page.getByRole('heading', { name: /One Region/ }).waitFor();
await page.getByText('Room N161').first().waitFor();
assert.equal(await page.locator('a[href^="mailto:"]').count(), 2, 'only the two sponsor emails');
assert.equal(await page.getByText(/9\d{6}@/).count(), 0, 'no student emails');
await page.screenshot({ path: `${out}/h1-home-mobile.png`, fullPage: true });
assert.equal(await page.locator('a[href="./passport/"]').count(), 1, 'passport linked only from the trip card');
assert.ok((await page.locator('a[href="https://munster.instructure.com/courses/9152"]').count()) >= 2, 'Canvas course linked');
await page.getByText('8:45').first().waitFor();
await page.getByRole('link', { name: 'Open the passport' }).click();
await page.waitForURL(/\/passport\/$/);
// Old-style hash links on the homepage are forwarded to the passport.
await page.goto(HOME + '#/itinerary');
await page.waitForURL(/\/passport\/#\/itinerary$/);
await page.goto(APP);
// keyboard only
await page.getByRole('button', { name: 'OPEN YOUR PASSPORT' }).focus();
await page.keyboard.press('Enter');
await page.getByLabel('Passport cover').waitFor({ state: 'detached' });
await page.getByLabel('Your first name').focus();
await page.keyboard.type('Ελένη');
await page.keyboard.press('Tab');
await page.keyboard.type('Ελληνικά & Friends');
await page.keyboard.press('Tab');
await page.keyboard.type('olive7');
await page.getByRole('button', { name: 'ISSUE MY PASSPORT' }).focus();
await page.keyboard.press('Enter');
await page.getByText('Your journey').waitFor();

const fill = async (sel, text) => page.locator(sel).fill(text);
const mark = async (n) => {
  await page.getByRole('button', { name: `Mark challenge ${n} complete` }).focus();
  await page.keyboard.press('Enter');
};
await page.goto(APP + '#/page/greek');
await fill('#ch-1-a', 'Issuing visas');
await fill('#ch-1-b', 'Supporting Greek citizens');
await mark(1);
await fill('#ch-2-a', 'Greek is one of the oldest written languages still spoken.');
await mark(2);
await page.goto(APP + '#/page/serbian');
await fill('#ch-3-a', 'Passport renewals');
await mark(3);
await fill('#ch-4-a', 'Serbian Christmas is celebrated on January 7.');
await mark(4);
await page.goto(APP + '#/page/christmas');
await fill('#ch-6-a', 'Wreath on a door');
await fill('#ch-6-b', 'Lights in the trees');
await fill('#ch-6-c', 'Giant ornament');
await mark(6);
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
await page.setInputFiles('#team-photo-input', { name: 't.png', mimeType: 'image/png', buffer: png });
await page.getByAltText('Your group photo').waitFor();
await mark(7);
await page.goto(APP + '#/page/culture');
await fill('#ch-8-greek', 'Καλά Χριστούγεννα');
await fill('#ch-8-serbian', 'Srećan Božić');
await mark(8);
await fill('#ch-9-greek', 'Kalanta carols sung door to door');
await fill('#ch-9-serbian', 'Badnjak oak branch on Christmas Eve');
await mark(9);
await fill('#ch-10-a', 'Orthodox Christmas traditions and circle dances');
await mark(10);
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/s1-culture-stamped.png` });

await page.goto(APP + '#/');
await page.reload(); // refresh persistence
await page.getByText('100% complete').waitFor();
// Finishing everything opens the one-time celebration; close it like a student would.
const celebration = page.getByRole('dialog', { name: 'Passport complete!' });
await celebration.waitFor({ timeout: 5000 });
await celebration.getByRole('button', { name: 'Close and go back to my passport' }).click();
await celebration.waitFor({ state: 'detached' });
await page.screenshot({ path: `${out}/s2-dashboard-complete.png`, fullPage: true });
await page.getByRole('link', { name: /Explorer certificate/ }).click();
await page.getByText('OFFICIAL BALKAN EXPLORER').waitFor();
await page.screenshot({ path: `${out}/s3-certificate.png`, fullPage: true });
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download certificate' }).click()]);
await dl.saveAs(`${out}/s4-certificate-download.png`);

// desktop
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(APP + '#/page/culture');
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/s5-desktop.png` });
await page.goto(APP + '#/itinerary');
await page.getByText('Menu will be revised').first().waitFor();
await page.screenshot({ path: `${out}/s7-desktop-itinerary.png`, fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: `${out}/s8-mobile-itinerary.png`, fullPage: true });
await page.goto(APP + '#/page/greek');
await page.screenshot({ path: `${out}/s9-mobile-greek.png`, fullPage: true });
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(HOME);
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/h2-home-desktop.png`, fullPage: true });
await page.goto(APP + '#/more');
// The passport links back to the club website (site root).
assert.equal(await page.getByRole('link', { name: /Club website/ }).getAttribute('href'), HOME);
await page.screenshot({ path: `${out}/s6-desktop-more.png`, fullPage: true });

assert.deepEqual(errors, [], 'no page errors');
// Consulate photos are optional (the page hides them until they are added).
assert.deepEqual(missing.filter((u) => !/consulate\.jpg$/.test(u)), [], 'no 404s under the subpath');
console.log('Subpath + full passport + certificate: passed');
await browser.close();
server.close();

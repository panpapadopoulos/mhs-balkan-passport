// End-to-end test of the submission flow against the local mock backend.
// Prereqs (two terminals):
//   npm run mock-backend
//   VITE_APPS_SCRIPT_URL=http://localhost:8787/exec npx vite --port 5174
// Then: node e2e/backend.mjs
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const APP = process.env.URL ?? 'http://localhost:5174/passport/';
const MOCK = 'http://localhost:8787';
const admin = (q) => fetch(`${MOCK}/__admin?${q}`).then((r) => r.json());
const out = 'e2e/screenshots';

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

const step = (name) => console.log('•', name);
const waitText = (t) => page.getByText(t).first().waitFor({ timeout: 15000 });

await page.goto(APP);
await page.getByRole('button', { name: 'OPEN YOUR PASSPORT' }).click();
await page.getByLabel('Your first name').fill('Marko');
await page.getByLabel('Group name').fill('Kolo Crew');
await page.getByRole('button', { name: 'ISSUE MY PASSPORT' }).click();

step('registering a passport adds the student to the group right away');
for (let i = 0; i < 40 && !(await admin('')).teams.length; i++) await page.waitForTimeout(250);
assert.equal((await admin('')).teams[0]?.[0], 'kolo-crew');

step('submit challenge 3 online');
await page.goto(APP + '#/page/serbian');
await page.locator('#ch-3-a').fill('They renew passports for Serbian citizens in the US.');
await page.getByRole('button', { name: 'Mark challenge 3 complete' }).click();
await waitText('Sent to sponsors, waiting for review');
let st = await admin('');
assert.equal(st.teams[0][0], 'kolo-crew');
assert.equal(st.subs.length, 1);

step('offline: answer queues, then sends on reconnect');
await ctx.setOffline(true);
await page.locator('#ch-4-a').fill('Serbia celebrates Christmas on January 7th.');
await page.getByRole('button', { name: 'Mark challenge 4 complete' }).click();
await waitText('Offline');
await page.screenshot({ path: `${out}/b1-offline-queued.png` });
st = await admin('');
assert.equal(st.subs.length, 1, 'nothing sent while offline');
await ctx.setOffline(false);
await page.evaluate(() => window.dispatchEvent(new Event('online')));
await page.getByText('Sent to sponsors, waiting for review').nth(1).waitFor({ timeout: 20000 });
st = await admin('');
assert.equal(st.subs.length, 2);

step('edit after sending shows "Send update"; resend updates the same row (no duplicate)');
await page.locator('#ch-4-a').fill('Serbia celebrates Christmas on January 7th with česnica bread.');
await waitText('Edited since you sent it');
await page.getByRole('button', { name: 'Send update' }).click();
await page.getByText('Sent to sponsors, waiting for review').nth(1).waitFor({ timeout: 15000 });
st = await admin('');
assert.equal(st.subs.length, 2, 'update reused the row');

step('photo upload (challenge 7)');
await page.goto(APP + '#/page/christmas');
// 1x1 PNG generated on the fly
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
await page.setInputFiles('#team-photo-input', { name: 'team.png', mimeType: 'image/png', buffer: png });
await page.getByAltText('Your group photo').waitFor();
await page.getByRole('button', { name: 'Mark challenge 7 complete' }).click();
await page.getByText('Sent to sponsors, waiting for review').first().waitFor({ timeout: 15000 });
st = await admin('');
assert.ok(st.subs.some(([k]) => k.startsWith('kolo-crew#') && k.endsWith('#7')));

step('sponsor approves points; passport shows the official score');
await admin('award=kolo-crew&challenge=3&points=8');
await page.goto(APP + '#/page/serbian');
await page.reload();
await waitText('Reviewed: 8 of 10 points awarded');
await page.goto(APP + '#/');
await waitText('Official: 8 points approved');

step('leaderboard: hidden, then visible with approved points only');
await page.goto(APP + '#/leaderboard');
await waitText('Results are under wraps');
await admin('visible=true');
await page.getByRole('button', { name: 'Refresh' }).click();
await waitText('Kolo Crew');
await page.screenshot({ path: `${out}/b2-leaderboard.png`, fullPage: true });

step('a second student joins the same group on another phone (case-insensitive name)');
{
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await ctx2.newPage();
  await p2.goto(APP);
  await p2.getByRole('button', { name: 'OPEN YOUR PASSPORT' }).click();
  await p2.getByLabel('Your first name').fill('Ana');
  await p2.getByLabel('Group name').fill('kolo  crew');
  await p2.getByRole('button', { name: 'ISSUE MY PASSPORT' }).click();
  await p2.goto(APP + '#/page/serbian');
  await p2.locator('#ch-3-a').fill('Issuing documents for citizens abroad.');
  await p2.getByRole('button', { name: 'Mark challenge 3 complete' }).click();
  await p2.getByText('Sent to sponsors, waiting for review').first().waitFor({ timeout: 15000 });
  st = await admin('');
  assert.equal(st.teams.length, 1, 'both students are in one group');
  const rows3 = st.subs.filter(([k]) => k.endsWith('#3'));
  assert.equal(rows3.length, 2, 'each student has their own row');
  await ctx2.close();
}
await page.getByRole('button', { name: 'Refresh' }).click();
await page.getByText('8', { exact: true }).first().waitFor();

step('closed submissions are reported, not lost');
await admin('open=false');
await page.goto(APP + '#/page/culture');
await page.locator('#ch-10-a').fill('Orthodox Christian holidays and circle dances');
await page.getByRole('button', { name: 'Mark challenge 10 complete' }).click();
await waitText('Submissions are closed right now');
await page.screenshot({ path: `${out}/b3-closed.png`, fullPage: true });
await admin('open=true');
await page.getByRole('button', { name: 'Try again' }).click();
await page.getByText('Sent to sponsors, waiting for review').first().waitFor({ timeout: 15000 });

assert.deepEqual(errors, []);
console.log('\nAll backend flow checks passed.');
await browser.close();

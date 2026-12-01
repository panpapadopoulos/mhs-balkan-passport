# Munster Balkan Culture Club website + Balkan Passport

Live at **https://munsterbalkanclub.com** (club homepage) and **https://munsterbalkanclub.com/passport/** (the Balkan Passport app). Both are built from this repository and deployed together to GitHub Pages.

| Page | Source | Edit |
|---|---|---|
| Club homepage | `index.html`, `src/site/` | Text is plain HTML in `index.html`; photos in `public/site/` |
| Balkan Passport | `passport/index.html`, `src/` | See below |

The homepage lists sponsor emails only. Student officers appear by name and role, never with email addresses.

## Custom domain

`public/CNAME` holds `munsterbalkanclub.com`. One-time setup: in the repo go to **Settings → Pages → Custom domain**, enter `munsterbalkanclub.com`, then tick **Enforce HTTPS** once it is offered. At the domain registrar, add four **A** records for `@` pointing to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153, plus a **CNAME** record for `www` pointing to `panpapadopoulos.github.io`.

---

# Balkan Passport Challenge — Chicago Christmas Edition 2026

A mobile-first digital passport for the **Munster High School Balkan Culture Club** excursion to Chicago on **Wednesday, December 9, 2026**. Every student opens their own passport, joins a group by typing the group name they agreed on, completes nine challenges across four passport pages, earns stamps, and finishes with an *Official Balkan Explorer* certificate.

Sponsors: Panagiotis Papadopoulos and Koula Amanatidis.

---

## What's inside

| Part | Where | Notes |
|---|---|---|
| Website (React + TypeScript + Vite + Tailwind) | `src/` | Static; hosted on GitHub Pages |
| Challenges, categories | `src/data/challenges.ts` | **Edit content here** |
| Schedule, addresses (consulates, Aritzia, Greek Islands) | `src/data/schedule.ts` | |
| Lunch menu (placeholders) | `src/data/menu.ts` | Replace items, set `final: true` |
| Consulate photos | `public/brand/greek-consulate.jpg`, `public/brand/serbian-consulate.jpg` | Optional; hidden until added |
| Site settings | `src/config.ts` + GitHub repository variables | Public values only |
| Scoring backend (optional) | `apps-script/Code.gs` | Google Apps Script inside a private Google Sheet |
| Fake backend for local testing | `scripts/mock-backend.mjs` | Development only |
| Unit tests | `tests/` | `npm test` |
| Browser tests | `e2e/` | Uses Microsoft Edge or Chrome already installed |
| Deployment | `.github/workflows/deploy.yml` | GitHub Actions → GitHub Pages |
| Club artwork | `public/brand/`, originals in `brand-source/` | |

## Run it locally

Requires Node.js 20+.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests
npm run build        # production build into dist/
npm run preview      # serve the production build
```

To try it on a phone, use the "Network" address Vite prints (same Wi-Fi).

## How data works (read this)

1. **On the phone (always):** every answer, the group photo, stamps and progress are saved in that browser (`localStorage`, photo in IndexedDB). This survives refreshes and works offline. It is **device-specific**: each student's passport lives on their own phone, and clearing browser data or using private mode erases it.
2. **With the sponsors (only if the backend is set up):** when a student marks a challenge complete, it is queued and sent to a private Google Sheet. If there's no signal it retries automatically. The app always shows which state each answer is in: *saved on this phone*, *waiting to send*, *sent*, *reviewed*.
3. **Points:** marking a challenge complete never awards points. Only points a sponsor types into the Sheet are official (0–10, partial credit welcome). The passport shows "pending" points until then.
4. **Groups:** students form groups themselves and all type the same group name (capitals and extra spaces don't matter, spelling does). Each student's answer is its own row in the Sheet. A group's leaderboard score is the **best approved answer per challenge** from anyone in the group, added up (max 90). To use an average instead, change `groupScore_()` in `apps-script/Code.gs`.

Without the backend the app runs in **local-only mode**: everything works, sponsors check passports in person at regroup, and the Results tab honestly says shared results aren't set up.

## Setting up the scoring backend (Google Sheet + Apps Script)

Done once by a sponsor, about 10 minutes.

1. Create a new Google Sheet in the sponsor's school Google account, e.g. *Balkan Passport 2026 — Scoring*. **Do not share it publicly.** Share it only with the co-sponsor.
2. **Extensions → Apps Script.** Replace the contents of `Code.gs` with `apps-script/Code.gs` from this repo. In Project Settings, tick "Show appsscript.json" and paste `apps-script/appsscript.json`. Save.
3. Reload the Sheet. A **Balkan Passport** menu appears. Run **Set up sheets** and approve the permissions. This creates the *Settings*, *Groups*, *Submissions* and *Leaderboard* tabs plus a private Drive folder for team photos.
4. In Apps Script: **Deploy → New deployment → Web app**, *Execute as:* **Me**, *Who has access:* **Anyone**. Copy the URL ending in `/exec`.
5. In GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable** named `APPS_SCRIPT_URL` with that URL. Re-run the deploy workflow.

"Anyone" means phones can send answers without a Google login. They can't read anything back except their own passport's review status and, when you allow it, the leaderboard (team names and approved points only).

### Optional: group codes

Usually not needed. If you want them: on the *Groups* tab, add one row per group with only the **Group code** column filled (e.g. `OLIVE7`). Set `REQUIRE_TEAM_CODE` to `TRUE` on the *Settings* tab. Hand each group its code on paper. The group name fills in when the first student registers.

Group codes prevent mix-ups. **They are not passwords or authentication.** Anyone with the site and a code could join that group. That is acceptable here because sponsors review every answer.

### During the event (sponsor workflow)

- **Review:** open the *Submissions* tab. Each student has one row per challenge, with their group and first name (resubmissions update the same row; identical resends are ignored). Filter by the *Group* column to review a group together. Photo links open the private Drive file.
- **Score:** type 0–10 in **Awarded points**. Status flips to *Reviewed*. Add notes if helpful. If a student edits an answer after review, the row shows *Needs re-review*.
- **Leaderboard:** hidden by default. Use **Balkan Passport → Show leaderboard to students** at regroup.
- **Stop submissions:** **Close submissions**. Phones show a clear message and keep answers locally.
- **Export:** **Export submissions (CSV to Drive)**, or File → Download.

### After the event

Delete the photo folder and the Sheet when the club no longer needs them. Undeploy the web app (Deploy → Manage deployments → Archive).

## Deploying to GitHub Pages

1. Create a GitHub repository and push this folder to the `main` branch.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Optional variables (Settings → Secrets and variables → Actions → Variables):
   - `APPS_SCRIPT_URL`: backend URL (see above). Empty means local-only mode.
   - `SCHEDULE_LOCK`: `true` keeps each page closed until its scheduled time (Chicago time) on December 9. Off by default.
4. Push to `main` (or run the workflow manually). The site appears at `https://<user>.github.io/<repo>/`.

The app uses `#/` hash URLs and a relative base path, so it works under any repository subpath with no extra configuration.

### QR code

Open the deployed site → **More**. The QR code is generated from the site's **actual address**. Print it from the deployed site, not from a local preview (the page warns you if you're on a local address).

## Editing content

- **Challenge wording, hints, minimum answer length:** `src/data/challenges.ts`. Keep the numbers (1, 2, 3, 4, 6, 7, 8, 9, 10). Challenge 5 is intentionally skipped. If you add or remove challenges, also update `CHALLENGES` in `apps-script/Code.gs`.
- **Schedule:** `src/data/schedule.ts`.
- **Colors and type:** `src/styles/index.css` (`@theme` block).
- **Stamps:** `src/components/Stamps.tsx`. These are original designs and deliberately avoid official seals and coats of arms.

## Testing

```bash
npm test                      # validation, progress, persistence, API errors, ranking
npm run typecheck

# Browser walkthrough (phone viewport) with screenshots in e2e/screenshots
npm run dev                   # terminal 1
npm run e2e                   # terminal 2

# Full submission flow against the fake backend
npm run mock-backend                                              # terminal 1
VITE_APPS_SCRIPT_URL=http://localhost:8787/exec npx vite --port 5174   # terminal 2
node e2e/backend.mjs                                              # terminal 3
```

The backend flow test covers online submission, offline queueing and automatic resend, edit-and-resend without duplicates, photo upload, sponsor scoring appearing on the phone, the hidden and then visible leaderboard, and closed-submission recovery. The browser tests use Microsoft Edge (`BROWSER_CHANNEL=chrome` for Chrome).

## Privacy and safety

- No accounts, no emails, no location, no camera permission (the photo uses the normal file picker).
- First names only. They appear on the student's own passport and certificate and in the private Sheet, never on the leaderboard.
- Photos are shrunk on the phone (location metadata stripped by re-encoding) and stored in a private Drive folder.
- The public leaderboard shows group names and approved points only.
- In-app reminders: stay with your chaperone; photograph only your group and decorations, never consulate buildings, security areas or strangers.

## Limitations

- The Apps Script endpoint is public by design. Group codes reduce mistakes but don't authenticate. Abuse is limited by validation, size caps and sponsor review, not by identity.
- Apps Script can be slow (1–3 s) and handles roughly 30 simultaneous requests. That is fine for a class-sized group of students.
- Each passport is separate: a student's answers don't appear on groupmates' phones. The group only comes together in the Sheet and on the leaderboard.
- A typo in the group name creates a separate group. Sponsors can fix it by editing the *Group ID* of those rows in the Sheet, or by asking the student to start over (More → Start over).
- iPhone HEIC photos depend on the browser converting them (Safari does). Other browsers may ask for a JPEG.

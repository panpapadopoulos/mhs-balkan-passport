# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + TypeScript + Vite + Tailwind CSS + Lucide icons, static build deployed to GitHub Pages (under a repository subpath) via GitHub Actions. Optional backend: Google Apps Script web app + private Google Sheet + private Google Drive folder. (Pinned by the user's brief.)

## Users

- **Students** (high schoolers, Munster High School Balkan Culture Club), in teams of about five (about four teams; count not fixed), on their own smartphones, outdoors in downtown Chicago in December, often wearing gloves, on cellular data. Job: complete nine challenges between 10:00 and 11:30 AM while walking between two consulates.
- **Sponsors**: Panagiotis Papadopoulos (Substitute Teacher, Co-Sponsor) and Koula Amanatidis (Computer Science & Business Teacher, Co-Sponsor). Job: review team submissions, approve or adjust points, announce results.
- **Chaperones**: keep groups together; may glance at a phone to confirm progress.

## Product Purpose

Balkan Passport Challenge turns the club's Chicago Christmas excursion (Wednesday, December 9, 2026) into a guided, scored cultural challenge: Greek Consulate, Serbian Consulate, an outdoor Christmas scavenger hunt, and Balkan cultural questions. Success: every team finishes all nine challenges on time, the sponsors can score fairly from one place, and students leave having learned something about Greek, Serbian and North Macedonian traditions.

## Positioning

A digital passport for one specific day: each mission category is a passport page that earns its own original stamp, and the passport closes with an "Official Balkan Explorer" certificate. Not a generic quiz or form.

## Operating Context

- Accessed by QR code; first load on mobile data, possibly weak signal between buildings.
- Schedule: 8:45 meet at Door J, Munster High School · 9:00 buses leave · 10:00–10:30 Greek Consulate · 10:30–10:40 walk · 10:40–11:00 Serbian Consulate · 11:00–11:20 outdoor scavenger hunt · 11:20–11:30 regroup and final scoring · 11:30 depart for Greektown.
- Scavenger hunt stays in the immediate vicinity of the consulates; students remain with their group and chaperone.
- Sponsors review in a private Google Sheet (their Google login is the access control); a custom Sheet menu supports export and recalculation.

## Capabilities and Constraints

- Nine official challenges, numbered 1, 2, 3, 4, 6, 7, 8, 9, 10 (5 intentionally skipped), 10 points each, 90 total.
- Local progress persists in localStorage (per device, not synced). Student "complete" ≠ verified score; only sponsor-approved points are official; partial credit allowed.
- Shared submissions, approved points and leaderboard only via the Apps Script backend, configured by one public endpoint URL. No secrets in frontend code. A team access code is a duplicate/mix-up guard, not authentication.
- Team photo: compressed on device, uploaded to a private Drive folder via Apps Script; kept locally with retry on failure; never public.
- No accounts, no emails, no geolocation, no camera permission required (file picker only). Leaderboard shows team names only, never student names.
- No clock-based locking unless an administrator explicitly enables it.
- QR code must point to the real deployed URL (derived at runtime), never an invented one.
- No push or deployment until the user approves.

## Brand Commitments

- Name: Balkan Passport Challenge — Chicago Christmas Edition. Organization: Munster High School Balkan Culture Club (est. 2024). Motto: EXPLORE • CELEBRATE • CONNECT.
- Club crest assets (color crest, monochrome crest, banners) supplied by the user.
- Palette pinned by the brief: midnight navy #10233F, deep navy #081629, antique gold #C6A667, warm ivory #F7F2E8; accents Christmas red #A82D35, forest green #245B47.
- Stamps are original decorative designs, never reproductions of official government seals; no controversial political or historical symbolism.

## Evidence on Hand

- Crest and banners: `public/brand/` (copied from the user's attachments).
- No real submissions, scores or photos exist; the leaderboard must never show fabricated data.

## Product Principles

1. Honest state over impressive state: local, submitted, and approved are always visibly different.
2. One-thumb, outdoor-first: big targets, high contrast, nothing that fails in the cold or on a weak signal.
3. Privacy by default for minors: collect the minimum, publish only team names and approved points.
4. Ceremony where it is earned: opening the passport and earning a stamp feel special; everything else is fast.

## Accessibility & Inclusion

WCAG AA contrast in bright daylight; full keyboard operability on desktop; respects reduced motion; inclusive of all Balkan heritage students, not only Greek and Serbian.

// DEVELOPMENT ONLY: an in-memory stand-in for the Apps Script web app, speaking
// the same protocol, so the submission flow can be tested locally.
// Run: npm run mock-backend   then   VITE_APPS_SCRIPT_URL=http://localhost:8787/exec npm run dev
// Not for production: no persistence, no auth. Flags via env:
//   MOCK_FAIL_RATE=0.3   randomly fail 30% of requests (500)
//   MOCK_VISIBLE=true    leaderboard visible
import http from 'node:http';

const port = Number(process.env.PORT ?? 8787);
const failRate = Number(process.env.MOCK_FAIL_RATE ?? 0);
const settings = { open: true, visible: process.env.MOCK_VISIBLE === 'true', requireCode: process.env.MOCK_REQUIRE_CODE === 'true' };
const teams = new Map(); // id -> {name, code}
const subs = new Map(); // `${id}#${n}` -> {hash, awarded, status, receivedAt}
const VALID = new Set([1, 2, 3, 4, 6, 7, 8, 9, 10]);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'team';

function handle(method, params, body) {
  if (method === 'GET') {
    if (params.get('action') === 'leaderboard') {
      if (!settings.visible) return { ok: true, visible: false, updatedAt: new Date().toISOString(), teams: [] };
      // Group score = best awarded points per challenge across the group's passports.
      const rows = [...teams.entries()].map(([id, t]) => {
        const mine = [...subs.entries()].filter(([k]) => k.startsWith(id + '#'));
        const best = {};
        const submitted = new Set();
        for (const [k, v] of mine) {
          const n = k.split('#')[2];
          submitted.add(n);
          if (v.awarded != null) best[n] = Math.max(best[n] ?? 0, v.awarded);
        }
        return { name: t.name, completed: submitted.size, approvedPoints: Object.values(best).reduce((s, p) => s + p, 0) };
      });
      return { ok: true, visible: true, updatedAt: new Date().toISOString(), teams: rows };
    }
    if (params.get('action') === 'team') {
      const id = params.get('teamId');
      const device = params.get('deviceId');
      if (!teams.has(id)) return { ok: false, error: 'unknown_team' };
      const review = {};
      for (const [k, v] of subs) if (k.startsWith(`${id}#${device}#`)) review[k.split('#')[2]] = { awarded: v.awarded, status: v.status };
      return { ok: true, review };
    }
    return { ok: false, error: 'unknown_action' };
  }
  if (body.action === 'register') {
    if (settings.requireCode && !body.code) return { ok: false, error: 'code_required' };
    const id = slug(body.teamName);
    if (!teams.has(id)) teams.set(id, { name: body.teamName, code: body.code ?? '' });
    return { ok: true, teamId: id, teamName: teams.get(id).name };
  }
  if (body.action === 'submit') {
    if (!settings.open) return { ok: false, error: 'closed' };
    if (!VALID.has(Number(body.challenge))) return { ok: false, error: 'invalid' };
    const t = teams.get(body.teamId);
    if (!t) return { ok: false, error: 'unknown_team' };
    if (t.code && t.code !== body.code) return { ok: false, error: 'bad_code' };
    if (body.challenge === 7 && (!body.photo?.data || body.photo.data.length > 1_400_000)) return { ok: false, error: 'too_large' };
    const key = `${body.teamId}#${body.deviceId}#${body.challenge}`; // one row per passport per challenge
    const prev = subs.get(key);
    if (prev && prev.hash === body.hash) return { ok: true, result: 'duplicate', receivedAt: prev.receivedAt };
    const receivedAt = new Date().toISOString();
    subs.set(key, { hash: body.hash, awarded: prev?.awarded ?? null, status: prev?.status === 'reviewed' ? 'rereview' : 'pending', receivedAt });
    return { ok: true, result: prev ? 'updated' : 'received', receivedAt };
  }
  return { ok: false, error: 'unknown_action' };
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (url.pathname === '/__admin') {
      // e.g. /__admin?award=group-id&challenge=3&points=8 (awards every passport's row)  or  ?visible=true  or ?open=false
      if (url.searchParams.has('award')) {
        const prefix = url.searchParams.get('award') + '#';
        const n = url.searchParams.get('challenge');
        for (const [k, s] of subs) {
          if (k.startsWith(prefix) && k.endsWith('#' + n)) Object.assign(s, { awarded: Number(url.searchParams.get('points')), status: 'reviewed' });
        }
      }
      if (url.searchParams.has('visible')) settings.visible = url.searchParams.get('visible') === 'true';
      if (url.searchParams.has('open')) settings.open = url.searchParams.get('open') === 'true';
      res.end(JSON.stringify({ settings, teams: [...teams], subs: [...subs] }, null, 2));
      return;
    }
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      if (Math.random() < failRate) {
        res.statusCode = 500;
        return res.end('boom');
      }
      let body = {};
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        return res.end(JSON.stringify({ ok: false, error: 'invalid' }));
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(handle(req.method, url.searchParams, body)));
    });
  })
  .listen(port, () => console.log(`Mock backend on http://localhost:${port}/exec`));

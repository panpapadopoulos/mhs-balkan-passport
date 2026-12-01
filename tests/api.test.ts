import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/config', () => ({
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/TEST/exec',
  backendConfigured: () => true,
  SCHEDULE_LOCK: false,
  MAX_PHOTO_BYTES: 900000,
}));

const { submitChallenge, fetchLeaderboard, rankRows, ApiError, registerTeam } = await import('../src/lib/api');

type MockFetch = ReturnType<typeof vi.fn>;
const ok = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
const as = (f: MockFetch) => f as unknown as typeof fetch;
const input = { teamId: 't', code: '', deviceId: 'd', student: 'Ana', challenge: 1, answers: { a: 'x' }, hash: 'h' };

describe('api client', () => {
  it('sends a CORS-simple text/plain POST', async () => {
    const f = ok({ ok: true, result: 'received', receivedAt: 'now' });
    await submitChallenge(input, as(f));
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit & { headers: Record<string, string> }];
    expect(String(url)).toContain('/exec');
    expect(init.headers['Content-Type']).toMatch(/^text\/plain/);
    expect(JSON.parse(String(init.body)).action).toBe('submit');
  });
  it('treats duplicates as success', async () => {
    const r = await submitChallenge(input, as(ok({ ok: true, result: 'duplicate', receivedAt: 'x' })));
    expect(r.result).toBe('duplicate');
  });
  it('maps server rejections to friendly, non-retryable errors', async () => {
    const err = await submitChallenge(input, as(ok({ ok: false, error: 'bad_code' }))).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.retryable).toBe(false);
    expect(err.message).toMatch(/team code/);
  });
  it('busy and HTTP errors are retryable', async () => {
    expect((await submitChallenge(input, as(ok({ ok: false, error: 'busy' }))).catch((e) => e)).retryable).toBe(true);
    const f500 = vi.fn(async () => new Response('x', { status: 500 }));
    expect((await submitChallenge(input, as(f500)).catch((e) => e)).retryable).toBe(true);
  });
  it('network failure is an offline, retryable error', async () => {
    const boom = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const e = await registerTeam({ teamName: 'a', code: '', student: 'Ana', deviceId: 'd' }, as(boom)).catch((x) => x);
    expect(e.kind).toBe('offline');
    expect(e.retryable).toBe(true);
  });
  it('non-JSON replies (e.g. a Google login page) are reported clearly', async () => {
    const html = vi.fn(async () => new Response('<html>', { status: 200 }));
    const e = await fetchLeaderboard(as(html)).catch((x) => x);
    expect(e.message).toMatch(/Anyone/);
  });
  it('ranks with ties sharing a place', () => {
    const r = rankRows([
      { name: 'A', approvedPoints: 50, completed: 9 },
      { name: 'B', approvedPoints: 70, completed: 9 },
      { name: 'C', approvedPoints: 50, completed: 9 },
      { name: 'D', approvedPoints: 20, completed: 4 },
    ]);
    expect(r.map((x) => [x.name, x.rank])).toEqual([
      ['B', 1],
      ['A', 2],
      ['C', 2],
      ['D', 4],
    ]);
  });
});

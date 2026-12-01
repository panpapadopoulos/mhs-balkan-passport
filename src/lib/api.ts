import { APPS_SCRIPT_URL, backendConfigured } from '../config';
import type { Answers } from './validation';
import type { ReviewEntry } from '../state/types';

/**
 * Client for the optional Google Apps Script backend (see /apps-script).
 *
 * Requests use `Content-Type: text/plain` so the browser sends a "simple"
 * CORS request that Apps Script can answer without a preflight.
 * The group code is a mix-up guard, not authentication: anyone holding the
 * public URL and a code can submit as that team. Sponsors review everything.
 */

export type ApiErrorKind = 'offline' | 'timeout' | 'server' | 'rejected' | 'not_configured';

export class ApiError extends Error {
  constructor(
    public kind: ApiErrorKind,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
  /** Worth retrying automatically later. */
  get retryable(): boolean {
    return this.kind === 'offline' || this.kind === 'timeout' || this.kind === 'server' || this.code === 'busy';
  }
}

interface Envelope {
  ok: boolean;
  error?: string;
  message?: string;
  [k: string]: unknown;
}

const FRIENDLY: Record<string, string> = {
  bad_code: 'That team code was not recognised. Check it with a sponsor.',
  code_required: 'Your sponsors require a team code. Ask them for yours.',
  closed: 'Submissions are closed right now. Sponsors will reopen them if needed.',
  unknown_team: 'The scoring sheet does not know this team yet. Re-register from Settings.',
  too_large: 'That photo is too large to send. Try a different one.',
  invalid: 'The scoring sheet rejected this answer as incomplete.',
  busy: 'The scoring sheet is busy. Trying again shortly.',
};

async function request<T extends Envelope>(
  method: 'GET' | 'POST',
  params: Record<string, string> | null,
  body: unknown,
  timeoutMs = 20_000,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  if (!backendConfigured()) throw new ApiError('not_configured', 'No scoring backend is configured.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('offline', 'No connection. Your answers are safe on this phone.');
  }
  const url = new URL(APPS_SCRIPT_URL);
  if (params) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetchImpl(url.toString(), {
      method,
      redirect: 'follow',
      signal: ctrl.signal,
      headers: method === 'POST' ? { 'Content-Type': 'text/plain;charset=utf-8' } : undefined,
      body: method === 'POST' ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw new ApiError('timeout', 'The connection is too slow right now. Will retry.');
    throw new ApiError('offline', 'Could not reach the scoring sheet. Will retry when you have signal.');
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) throw new ApiError('server', `The scoring sheet answered with an error (${res.status}).`);
  let data: Envelope;
  try {
    data = (await res.json()) as Envelope;
  } catch {
    throw new ApiError('server', 'The scoring sheet sent an unreadable reply. Is the script deployed for "Anyone"?');
  }
  if (!data.ok) {
    const code = data.error ?? 'unknown';
    throw new ApiError('rejected', FRIENDLY[code] ?? data.message ?? 'The scoring sheet rejected the request.', code);
  }
  return data as T;
}

export interface RegisterResult extends Envelope {
  teamId: string;
  teamName: string;
}

export function registerTeam(
  input: { teamName: string; code: string; student: string; deviceId: string },
  fetchImpl?: typeof fetch,
) {
  return request<RegisterResult>('POST', null, { action: 'register', ...input }, 20_000, fetchImpl);
}

export interface SubmitResult extends Envelope {
  result: 'received' | 'updated' | 'duplicate';
  receivedAt: string;
}

export function submitChallenge(
  input: {
    teamId: string;
    code: string;
    deviceId: string;
    student: string;
    challenge: number;
    answers: Answers;
    hash: string;
    photo?: { mime: string; data: string };
  },
  fetchImpl?: typeof fetch,
) {
  return request<SubmitResult>('POST', null, { action: 'submit', ...input }, input.photo ? 60_000 : 20_000, fetchImpl);
}

export interface TeamStatus extends Envelope {
  review: Record<string, ReviewEntry>;
}

/** Review status of THIS passport's submissions (per device). */
export function fetchTeamStatus(teamId: string, code: string, deviceId: string, fetchImpl?: typeof fetch) {
  return request<TeamStatus>('GET', { action: 'team', teamId, code, deviceId }, null, 15_000, fetchImpl);
}

export interface LeaderboardRow {
  name: string;
  approvedPoints: number;
  completed: number;
}

export interface LeaderboardResult extends Envelope {
  visible: boolean;
  updatedAt: string;
  teams: LeaderboardRow[];
}

export function fetchLeaderboard(fetchImpl?: typeof fetch) {
  return request<LeaderboardResult>('GET', { action: 'leaderboard' }, null, 15_000, fetchImpl);
}

/** Ranks with ties sharing a place (1, 2, 2, 4). */
export function rankRows(rows: LeaderboardRow[]): (LeaderboardRow & { rank: number })[] {
  const sorted = [...rows].sort(
    (a, b) => b.approvedPoints - a.approvedPoints || b.completed - a.completed || a.name.localeCompare(b.name),
  );
  let lastPts = -1;
  let lastDone = -1;
  let lastRank = 0;
  return sorted.map((r, i) => {
    const rank = r.approvedPoints === lastPts && r.completed === lastDone ? lastRank : i + 1;
    lastPts = r.approvedPoints;
    lastDone = r.completed;
    lastRank = rank;
    return { ...r, rank };
  });
}

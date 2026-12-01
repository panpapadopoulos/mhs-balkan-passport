import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { backendConfigured } from '../config';
import { challengeByNumber } from '../data/challenges';
import { ApiError, fetchTeamStatus, registerTeam, submitChallenge } from '../lib/api';
import { answersHash } from '../lib/hash';
import { blobToBase64, loadPhotoBlob } from '../lib/photo';
import { computeProgress, type Progress } from '../lib/progress';
import { validateChallenge } from '../lib/validation';
import { loadState, saveState } from './persist';
import { reducer, type Action } from './reducer';
import type { PassportState } from './types';

interface Net {
  online: boolean;
  /** Last problem talking to the backend, shown once in the status strip. */
  problem: string | null;
  saved: boolean;
}

interface Store {
  state: PassportState;
  dispatch: (a: Action) => void;
  progress: Progress;
  net: Net;
  backend: boolean;
  /** Validates, marks complete, and queues for sending. Returns field errors if any. */
  complete: (n: number) => Record<string, string> | null;
  /** Re-queue a challenge for sending (after edits or a failure). */
  send: (n: number) => void;
  refreshReview: () => void;
}

const Ctx = createContext<Store | null>(null);

const RETRY_DELAYS = [4_000, 12_000, 30_000, 60_000];

function initial(): PassportState {
  const s = loadState();
  // A send interrupted by closing the tab is simply re-queued.
  const sync = { ...s.sync };
  for (const k of Object.keys(sync)) if (sync[+k].status === 'sending') sync[+k] = { ...sync[+k], status: 'queued' };
  return { ...s, sync };
}

export function PassportProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initial);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const [tick, setTick] = useState(0);
  const backend = backendConfigured();

  const stateRef = useRef(state);
  stateRef.current = state;
  const busy = useRef(false);
  // Backoff for the sign-up registration call (answers keep theirs in sync.retryAt).
  const regRetryAt = useRef(0);
  const regAttempts = useRef(0);

  useEffect(() => {
    setSaved(saveState(state));
  }, [state]);

  useEffect(() => {
    const up = () => {
      // Signal is back: try sign-up registration again straight away.
      regRetryAt.current = 0;
      regAttempts.current = 0;
      setOnline(true);
      setTick((t) => t + 1);
    };
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  const pump = useCallback(async () => {
    if (!backend || busy.current) return;
    const s = stateRef.current;
    if (!s.team) return;
    const now = Date.now();
    const queued = Object.entries(s.sync).filter(([, e]) => e.status === 'queued');
    // Respect backoff: an entry that just failed waits until its retryAt.
    const next = queued.find(([, e]) => !e.retryAt || e.retryAt <= now);
    if (!next) {
      // Nothing to send yet: register the passport with its group right away,
      // so sponsors see who has joined before the first answer arrives.
      if (queued.length > 0 || s.team.serverId || now < regRetryAt.current) return;
      busy.current = true;
      try {
        const reg = await registerTeam({ teamName: s.team.name, code: s.team.code, student: s.team.student, deviceId: s.deviceId });
        regAttempts.current = 0;
        dispatch({ type: 'setServerTeam', serverId: reg.teamId, name: reg.teamName });
        setProblem(null);
      } catch (err) {
        const e = err instanceof ApiError ? err : new ApiError('server', 'Could not reach the scoring sheet.');
        if (!e.retryable) {
          regRetryAt.current = Number.POSITIVE_INFINITY; // e.g. wrong group code: wait for the student
          setProblem(e.message);
        } else {
          const delay = RETRY_DELAYS[Math.min(regAttempts.current++, RETRY_DELAYS.length - 1)];
          regRetryAt.current = Date.now() + delay;
          setTimeout(() => setTick((t) => t + 1), delay + 50);
        }
      } finally {
        busy.current = false;
      }
      return;
    }
    const n = Number(next[0]);
    busy.current = true;
    try {
      let teamId = s.team.serverId;
      if (!teamId) {
        const reg = await registerTeam({
          teamName: s.team.name,
          code: s.team.code,
          student: s.team.student,
          deviceId: s.deviceId,
        });
        teamId = reg.teamId;
        dispatch({ type: 'setServerTeam', serverId: reg.teamId, name: reg.teamName });
      }
      const fresh = stateRef.current;
      const answers = fresh.answers[n] ?? {};
      const hash = answersHash(answers, n === 7 ? fresh.photo : null);
      let photo: { mime: string; data: string } | undefined;
      if (n === 7) {
        const blob = await loadPhotoBlob();
        if (!blob) throw new ApiError('rejected', 'The photo is missing from this phone. Add it again.', 'invalid');
        photo = { mime: blob.type || 'image/jpeg', data: await blobToBase64(blob) };
      }
      dispatch({ type: 'sync', n, entry: { status: 'sending' } });
      const res = await submitChallenge({
        teamId,
        code: fresh.team!.code,
        deviceId: fresh.deviceId,
        student: fresh.team!.student,
        challenge: n,
        answers,
        hash,
        photo,
      });
      dispatch({
        type: 'sync',
        n,
        entry: { status: 'submitted', submittedHash: hash, submittedAt: res.receivedAt, error: undefined, attempts: 0, retryAt: undefined },
      });
      setProblem(null);
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError('server', (err as Error).message || 'Something went wrong.');
      const attempts = (stateRef.current.sync[n]?.attempts ?? 0) + 1;
      if (e.code === 'unknown_team') dispatch({ type: 'setServerTeam', serverId: '', name: stateRef.current.team?.name ?? '' });
      if (e.retryable || e.code === 'unknown_team') {
        const delay = RETRY_DELAYS[Math.min(attempts - 1, RETRY_DELAYS.length - 1)];
        dispatch({ type: 'sync', n, entry: { status: 'queued', error: e.message, attempts, retryAt: Date.now() + delay } });
        setTimeout(() => setTick((t) => t + 1), delay + 50);
      } else {
        dispatch({ type: 'sync', n, entry: { status: 'failed', error: e.message, attempts } });
      }
      setProblem(e.message);
    } finally {
      busy.current = false;
      setTick((t) => t + 1);
    }
  }, [backend]);

  useEffect(() => {
    if (online) void pump();
  }, [state.sync, state.team, online, tick, pump]);

  const refreshReview = useCallback(async () => {
    const s = stateRef.current;
    if (!backend || !s.team?.serverId || !navigator.onLine) return;
    try {
      const res = await fetchTeamStatus(s.team.serverId, s.team.code, s.deviceId);
      const review: PassportState['review'] = {};
      for (const [k, v] of Object.entries(res.review)) review[Number(k)] = v;
      dispatch({ type: 'setReview', review, at: new Date().toISOString() });
    } catch {
      /* reviews are a nice-to-have; the status strip covers real send failures */
    }
  }, [backend]);

  useEffect(() => {
    if (!backend) return;
    void refreshReview();
    const id = setInterval(() => document.visibilityState === 'visible' && void refreshReview(), 60_000);
    const onVis = () => document.visibilityState === 'visible' && void refreshReview();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [backend, refreshReview, state.team?.serverId]);

  const complete = useCallback(
    (n: number) => {
      const c = challengeByNumber(n);
      if (!c) return { _form: 'Unknown challenge.' };
      const s = stateRef.current;
      const v = validateChallenge(c, s.answers[n], Boolean(s.photo));
      if (!v.ok) return v.errors;
      dispatch({ type: 'markComplete', n, at: new Date().toISOString() });
      if (backend) dispatch({ type: 'sync', n, entry: { status: 'queued', error: undefined, attempts: 0, retryAt: undefined } });
      return null;
    },
    [backend],
  );

  const send = useCallback(
    (n: number) => {
      if (!backend) return;
      dispatch({ type: 'sync', n, entry: { status: 'queued', error: undefined, attempts: 0, retryAt: undefined } });
    },
    [backend],
  );

  const progress = useMemo(() => computeProgress(state), [state]);

  const value = useMemo<Store>(
    () => ({ state, dispatch, progress, net: { online, problem, saved }, backend, complete, send, refreshReview }),
    [state, progress, online, problem, saved, backend, complete, send, refreshReview],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePassport(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePassport must be used inside PassportProvider');
  return v;
}

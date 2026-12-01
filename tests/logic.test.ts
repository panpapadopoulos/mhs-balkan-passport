import { beforeEach, describe, expect, it } from 'vitest';
import { CATEGORIES, CHALLENGES, TOTAL_POINTS, challengeByNumber } from '../src/data/challenges';
import { cleanFirstName, validateChallenge, validateFirstName, validateTeamName } from '../src/lib/validation';
import { computeProgress, hasUnsentChanges } from '../src/lib/progress';
import { reducer } from '../src/state/reducer';
import { STORAGE_KEY, emptyState, loadState, saveState } from '../src/state/persist';
import { answersHash } from '../src/lib/hash';
import { mrzLines } from '../src/lib/mrz';
import { categoryOpen, chicagoNow, scheduleMinutes } from '../src/lib/time';
import { href, parseHash } from '../src/lib/router';

const now = '2026-12-09T16:00:00.000Z';
const ch = (n: number) => challengeByNumber(n)!;

describe('official challenges', () => {
  it('has nine challenges numbered without 5, 10 points each, 90 total', () => {
    expect(CHALLENGES.map((c) => c.number)).toEqual([1, 2, 3, 4, 6, 7, 8, 9, 10]);
    expect(CHALLENGES.every((c) => c.points === 10)).toBe(true);
    expect(TOTAL_POINTS).toBe(90);
  });
  it('has the requested field counts', () => {
    expect(ch(1).fields).toHaveLength(2);
    expect(ch(6).fields).toHaveLength(3);
    expect(ch(7).kind).toBe('photo');
    expect(ch(8).fields).toHaveLength(2);
    expect(ch(9).fields).toHaveLength(2);
    expect(ch(10).fields[0].multiline).toBe(true);
  });
});

describe('validation', () => {
  it('rejects empty, too-short and letterless answers', () => {
    expect(validateChallenge(ch(1), {}).ok).toBe(false);
    expect(validateChallenge(ch(1), { a: 'ok', b: 'visas for travel' }).errors.a).toBeTruthy();
    expect(validateChallenge(ch(2), { a: '..............................' }).ok).toBe(false);
  });
  it('requires distinct answers where asked', () => {
    const r = validateChallenge(ch(6), { a: 'Wreath', b: 'wreath ', c: 'Lights' });
    expect(r.ok).toBe(false);
    expect(r.errors.b).toMatch(/different/);
    expect(validateChallenge(ch(6), { a: 'Wreath', b: 'Tree', c: 'Lights' }).ok).toBe(true);
  });
  it('accepts Greek and Cyrillic answers', () => {
    expect(validateChallenge(ch(8), { greek: 'Καλά Χριστούγεννα', serbian: 'Срећан Божић' }).ok).toBe(true);
  });
  it('photo challenge needs a photo, caption optional', () => {
    expect(validateChallenge(ch(7), {}, false).ok).toBe(false);
    expect(validateChallenge(ch(7), {}, true).ok).toBe(true);
  });
  it('group names and student first names', () => {
    expect(validateTeamName(' ')).toBeTruthy();
    expect(validateTeamName('Olive Branches')).toBeNull();
    expect(cleanFirstName('  Eleni Papas ')).toBe('Eleni');
    expect(validateFirstName('')).toBeTruthy();
    expect(validateFirstName('Μαρία')).toBeNull();
  });
});

describe('progress', () => {
  it('counts completion, claimed vs approved points, and stamps', () => {
    let s = emptyState();
    s = reducer(s, { type: 'markComplete', n: 1, at: now });
    s = reducer(s, { type: 'markComplete', n: 2, at: now });
    let p = computeProgress(s);
    expect(p).toMatchObject({ completed: 2, remaining: 7, percent: 22, claimedPoints: 20, approvedPoints: 0, stamps: ['greek'] });
    s = reducer(s, {
      type: 'setReview',
      review: { 1: { awarded: 7, status: 'reviewed' }, 2: { awarded: 15, status: 'reviewed' } },
      at: now,
    });
    p = computeProgress(s);
    expect(p.approvedPoints).toBe(17); // capped at 10 per challenge
    expect(p.allDone).toBe(false);
    for (const c of CHALLENGES) s = reducer(s, { type: 'markComplete', n: c.number, at: now });
    expect(computeProgress(s)).toMatchObject({ allDone: true, percent: 100, stamps: ['greek', 'serbian', 'christmas', 'culture'] });
  });

  it('editing an answer below the bar removes completion', () => {
    let s = emptyState();
    s = reducer(s, { type: 'setAnswer', n: 3, key: 'a', value: 'Passport renewals' });
    s = reducer(s, { type: 'markComplete', n: 3, at: now });
    s = reducer(s, { type: 'setAnswer', n: 3, key: 'a', value: 'P' });
    expect(s.completed[3]).toBeUndefined();
  });

  it('removing the photo un-completes challenge 7', () => {
    let s = reducer(emptyState(), { type: 'setPhoto', photo: { bytes: 1, width: 1, height: 1, savedAt: now } });
    s = reducer(s, { type: 'markComplete', n: 7, at: now });
    s = reducer(s, { type: 'setPhoto', photo: null });
    expect(s.completed[7]).toBeUndefined();
  });

  it('detects edits after sending', () => {
    let s = reducer(emptyState(), { type: 'setAnswer', n: 10, key: 'a', value: 'Orthodox Christmas customs' });
    s = reducer(s, { type: 'sync', n: 10, entry: { status: 'submitted', submittedHash: answersHash(s.answers[10]) } });
    expect(hasUnsentChanges(s, 10)).toBe(false);
    s = reducer(s, { type: 'setAnswer', n: 10, key: 'a', value: 'Kolo and oro circle dances' });
    expect(hasUnsentChanges(s, 10)).toBe(true);
  });
});

describe('persistence', () => {
  beforeEach(() => localStorage.clear());
  it('survives a save/load round trip (refresh)', () => {
    let s = emptyState();
    s = reducer(s, { type: 'register', team: { name: 'Olive', code: '', student: 'Ana', registeredAt: now } });
    s = reducer(s, { type: 'setAnswer', n: 1, key: 'a', value: 'Visas' });
    expect(saveState(s)).toBe(true);
    const back = loadState();
    expect(back.team?.name).toBe('Olive');
    expect(back.team?.student).toBe('Ana');
    expect(back.answers[1].a).toBe('Visas');
    expect(back.deviceId).toBe(s.deviceId);
  });
  it('upgrades passports saved before per-student passports', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, deviceId: 'old', team: { name: 'Olive', code: '', members: ['Ana'], registeredAt: now } }));
    expect(loadState().team).toMatchObject({ name: 'Olive', student: '' });
  });
  it('recovers from corrupt or foreign data', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadState().team).toBeNull();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99 }));
    expect(loadState().version).toBe(1);
  });
});

describe('misc', () => {
  it('MRZ lines are 44 characters', () => {
    const [a, b] = mrzLines('Ελένη', 'Ολυμπία Team', 'abc');
    expect(a).toHaveLength(44);
    expect(b).toHaveLength(44);
  });
  it('Chicago time and schedule lock', () => {
    expect(chicagoNow(new Date('2026-12-09T16:30:00Z'))).toEqual({ date: '2026-12-09', minutes: 630 });
    const serbian = CATEGORIES[1];
    expect(categoryOpen(serbian, new Date('2026-12-09T16:30:00Z'))).toBe(false);
    expect(categoryOpen(serbian, new Date('2026-12-09T16:41:00Z'))).toBe(true);
    expect(scheduleMinutes('11:30 AM')).toBe(690);
  });
  it('hash routes work under any subpath', () => {
    expect(parseHash('#/page/greek')).toEqual({ name: 'page', category: 'greek' });
    expect(parseHash('')).toEqual({ name: 'passport' });
    expect(href({ name: 'leaderboard' })).toBe('#/leaderboard');
  });
});

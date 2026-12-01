import { CATEGORIES, CHALLENGES, TOTAL_POINTS, challengesIn, type CategoryId } from '../data/challenges';
import type { PassportState } from '../state/types';
import { answersHash } from './hash';

export interface Progress {
  total: number;
  completed: number;
  remaining: number;
  percent: number;
  /** Points the team could earn for what it has marked complete. Not official. */
  claimedPoints: number;
  /** Sum of sponsor-awarded points. The only official number. */
  approvedPoints: number;
  reviewedCount: number;
  maxPoints: number;
  stamps: CategoryId[];
  allDone: boolean;
}

export function isComplete(state: PassportState, n: number): boolean {
  return Boolean(state.completed[n]);
}

export function categoryComplete(state: PassportState, id: CategoryId): boolean {
  return challengesIn(id).every((c) => isComplete(state, c.number));
}

export function categoryCount(state: PassportState, id: CategoryId): { done: number; total: number } {
  const list = challengesIn(id);
  return { done: list.filter((c) => isComplete(state, c.number)).length, total: list.length };
}

export function computeProgress(state: PassportState): Progress {
  const done = CHALLENGES.filter((c) => isComplete(state, c.number));
  let approvedPoints = 0;
  let reviewedCount = 0;
  for (const c of CHALLENGES) {
    const r = state.review[c.number];
    if (r && r.awarded !== null) {
      approvedPoints += Math.max(0, Math.min(c.points, r.awarded));
      reviewedCount += 1;
    }
  }
  const stamps = CATEGORIES.filter((cat) => categoryComplete(state, cat.id)).map((c) => c.id);
  return {
    total: CHALLENGES.length,
    completed: done.length,
    remaining: CHALLENGES.length - done.length,
    percent: Math.round((done.length / CHALLENGES.length) * 100),
    claimedPoints: done.reduce((s, c) => s + c.points, 0),
    approvedPoints,
    reviewedCount,
    maxPoints: TOTAL_POINTS,
    stamps,
    allDone: done.length === CHALLENGES.length,
  };
}

/** True when what is on the phone differs from what the server has. */
export function hasUnsentChanges(state: PassportState, n: number): boolean {
  const s = state.sync[n];
  if (!s?.submittedHash) return false;
  return s.submittedHash !== answersHash(state.answers[n], n === 7 ? state.photo : null);
}

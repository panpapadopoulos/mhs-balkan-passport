import type { PassportState } from './types';
import { randomId } from '../lib/hash';

/**
 * Progress lives in this browser's localStorage. It is per-device: it does not
 * sync between teammates' phones, and clearing site data erases it. Shared
 * results only exist once a submission reaches the Apps Script backend.
 */
export const STORAGE_KEY = 'balkan-passport:v1';

export function emptyState(): PassportState {
  return {
    version: 1,
    deviceId: randomId(),
    team: null,
    answers: {},
    completed: {},
    photo: null,
    sync: {},
    review: {},
    stampsSeen: [],
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function loadState(): PassportState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed: unknown = JSON.parse(raw);
    if (!isObj(parsed) || parsed.version !== 1) return emptyState();
    const base = emptyState();
    return {
      ...base,
      ...parsed,
      deviceId: typeof parsed.deviceId === 'string' ? parsed.deviceId : base.deviceId,
      answers: isObj(parsed.answers) ? (parsed.answers as PassportState['answers']) : {},
      completed: isObj(parsed.completed) ? (parsed.completed as PassportState['completed']) : {},
      sync: isObj(parsed.sync) ? (parsed.sync as PassportState['sync']) : {},
      review: isObj(parsed.review) ? (parsed.review as PassportState['review']) : {},
      stampsSeen: Array.isArray(parsed.stampsSeen) ? (parsed.stampsSeen as string[]) : [],
      // Passports saved before per-student passports existed have no student name.
      team: isObj(parsed.team) ? ({ student: '', ...parsed.team } as PassportState['team']) : null,
    } as PassportState;
  } catch {
    return emptyState();
  }
}

let warned = false;
export function saveState(state: PassportState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    if (!warned) {
      warned = true;
      console.warn('Could not save passport progress on this device', err);
    }
    return false;
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
}

import { challengeByNumber } from '../data/challenges';
import { validateChallenge, type Answers } from '../lib/validation';
import { emptyState } from './persist';
import type { PassportState, PhotoMeta, ReviewEntry, SyncEntry, Team } from './types';

export type Action =
  | { type: 'register'; team: Team }
  | { type: 'setServerTeam'; serverId: string; name: string }
  | { type: 'setAnswer'; n: number; key: string; value: string }
  | { type: 'markComplete'; n: number; at: string }
  | { type: 'unmark'; n: number }
  | { type: 'setPhoto'; photo: PhotoMeta | null }
  | { type: 'sync'; n: number; entry: Partial<SyncEntry> }
  | { type: 'setReview'; review: Record<number, ReviewEntry>; at: string }
  | { type: 'stampSeen'; category: string }
  | { type: 'finish'; at: string }
  | { type: 'celebrated' }
  | { type: 'reset'; keepDevice?: boolean };

function stillValid(n: number, answers: Answers | undefined, hasPhoto: boolean): boolean {
  const c = challengeByNumber(n);
  return c ? validateChallenge(c, answers, hasPhoto).ok : false;
}

function dropCompletion(state: PassportState, n: number): PassportState {
  if (!state.completed[n]) return state;
  const completed = { ...state.completed };
  delete completed[n];
  return { ...state, completed, finishedAt: undefined };
}

export function reducer(state: PassportState, action: Action): PassportState {
  switch (action.type) {
    case 'register':
      return { ...state, team: action.team };

    case 'setServerTeam':
      if (!state.team) return state;
      return { ...state, team: { ...state.team, serverId: action.serverId, name: action.name || state.team.name } };

    case 'setAnswer': {
      const answers = { ...state.answers, [action.n]: { ...(state.answers[action.n] ?? {}), [action.key]: action.value } };
      let next: PassportState = { ...state, answers };
      // An answer edited below the bar is no longer complete.
      if (next.completed[action.n] && !stillValid(action.n, answers[action.n], Boolean(next.photo))) {
        next = dropCompletion(next, action.n);
      }
      return next;
    }

    case 'markComplete':
      return { ...state, completed: { ...state.completed, [action.n]: action.at } };

    case 'unmark':
      return dropCompletion(state, action.n);

    case 'setPhoto': {
      let next: PassportState = { ...state, photo: action.photo };
      if (!action.photo) next = dropCompletion(next, 7);
      return next;
    }

    case 'sync':
      return {
        ...state,
        sync: { ...state.sync, [action.n]: { ...(state.sync[action.n] ?? { status: 'local' }), ...action.entry } },
      };

    case 'setReview':
      return { ...state, review: action.review, reviewFetchedAt: action.at };

    case 'stampSeen':
      return state.stampsSeen.includes(action.category)
        ? state
        : { ...state, stampsSeen: [...state.stampsSeen, action.category] };

    case 'finish':
      return state.finishedAt ? state : { ...state, finishedAt: action.at };

    case 'celebrated':
      return { ...state, celebrated: true };

    case 'reset': {
      const fresh = emptyState();
      return action.keepDevice ? { ...fresh, deviceId: state.deviceId } : fresh;
    }
  }
}

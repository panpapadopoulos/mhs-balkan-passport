import type { Answers } from '../lib/validation';

/**
 * Every student carries their own passport. `name` is the GROUP name that
 * friends agree on together; `student` is this passport holder's first name.
 */
export interface Team {
  name: string;
  /** Code assigned by sponsors, if any. A mix-up guard, not a password. */
  code: string;
  /** Passport holder's first name only. */
  student: string;
  /** Server team id once registered with the backend. */
  serverId?: string;
  registeredAt: string;
}

export type SyncStatus = 'local' | 'queued' | 'sending' | 'submitted' | 'failed';

export interface SyncEntry {
  status: SyncStatus;
  /** Hash of the answers that the server confirmed. */
  submittedHash?: string;
  submittedAt?: string;
  error?: string;
  attempts?: number;
  /** Epoch ms before which an automatic retry must not happen (backoff). */
  retryAt?: number;
}

export interface ReviewEntry {
  /** Points awarded by a sponsor, or null if not yet reviewed. */
  awarded: number | null;
  status: 'pending' | 'reviewed' | 'rereview';
}

export interface PhotoMeta {
  bytes: number;
  width: number;
  height: number;
  savedAt: string;
}

export interface PassportState {
  version: 1;
  deviceId: string;
  team: Team | null;
  answers: Record<number, Answers>;
  /** Challenge number -> ISO time the team marked it complete. */
  completed: Record<number, string>;
  photo: PhotoMeta | null;
  sync: Record<number, SyncEntry>;
  review: Record<number, ReviewEntry>;
  reviewFetchedAt?: string;
  /** Categories whose stamp animation has already played. */
  stampsSeen: string[];
  finishedAt?: string;
  /** The one-time "passport complete" celebration has been shown and closed. */
  celebrated?: boolean;
}

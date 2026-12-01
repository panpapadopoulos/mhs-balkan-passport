import type { Answers } from './validation';
import type { PhotoMeta } from '../state/types';

/** FNV-1a 32-bit. Used only to detect "answers changed since sending". */
export function fnv1a(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function answersHash(answers: Answers | undefined, photo?: PhotoMeta | null): string {
  const a = answers ?? {};
  const body = Object.keys(a)
    .sort()
    .map((k) => `${k}=${a[k].trim()}`)
    .join('\u0001');
  return fnv1a(body + (photo ? `|photo:${photo.bytes}:${photo.savedAt}` : ''));
}

export function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

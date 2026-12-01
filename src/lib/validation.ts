import type { Challenge } from '../data/challenges';

export type Answers = Record<string, string>;

export interface ValidationResult {
  ok: boolean;
  /** Field key -> message. `_form` holds challenge-level problems. */
  errors: Record<string, string>;
}

const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Letters in any script (Latin, Greek, Cyrillic…). */
const hasLetters = (s: string) => /\p{L}{2,}/u.test(s);

/**
 * Checks that an answer is a genuine attempt. This never awards points:
 * passing validation only lets a team mark the challenge complete locally.
 * Sponsors decide the points.
 */
export function validateChallenge(challenge: Challenge, answers: Answers | undefined, hasPhoto = false): ValidationResult {
  const errors: Record<string, string> = {};
  const a = answers ?? {};

  if (challenge.kind === 'photo') {
    if (!hasPhoto) errors._form = 'Add your group photo first.';
    return { ok: Object.keys(errors).length === 0, errors };
  }

  for (const field of challenge.fields) {
    const value = (a[field.key] ?? '').trim();
    if (field.minLength === 0) continue;
    if (!value) {
      errors[field.key] = 'This one is still empty.';
    } else if (value.length < field.minLength || !hasLetters(value)) {
      errors[field.key] = field.multiline
        ? 'Add a little more detail, a full sentence is best.'
        : 'That looks too short to be an answer.';
    }
  }

  if (challenge.distinctAnswers && Object.keys(errors).length === 0) {
    const seen = new Map<string, string>();
    for (const field of challenge.fields) {
      const v = normalize(a[field.key] ?? '');
      if (!v) continue;
      if (seen.has(v)) errors[field.key] = `Same as ${seen.get(v)}. Each answer needs to be different.`;
      else seen.set(v, field.label.toLowerCase());
    }
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

export function validateTeamName(name: string): string | null {
  const v = name.trim();
  if (v.length < 2) return 'Type your group name, at least 2 characters.';
  if (v.length > 32) return 'Keep it under 32 characters so it fits the passport.';
  if (!hasLetters(v) && !/\d/.test(v)) return 'Use letters or numbers.';
  return null;
}

/** First name only: trims and keeps the first word. */
export function cleanFirstName(raw: string): string {
  return (raw.trim().split(/\s+/)[0] ?? '').slice(0, 20);
}

export function validateFirstName(raw: string): string | null {
  const v = cleanFirstName(raw);
  if (!v) return 'Type your first name. It goes on your passport and certificate.';
  if (!hasLetters(v)) return 'Use letters for your name.';
  return null;
}

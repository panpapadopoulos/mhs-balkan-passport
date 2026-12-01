import type { Category } from '../data/challenges';
import { EVENT } from '../data/schedule';

/** Current date and minutes-after-midnight in Chicago, regardless of phone timezone. */
export function chicagoNow(now = new Date()): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

/** Only consulted when the schedule lock is enabled by sponsors. */
export function categoryOpen(c: Category, now = new Date()): boolean {
  const { date, minutes } = chicagoNow(now);
  if (date < EVENT.isoDate) return false;
  if (date > EVENT.isoDate) return true;
  return minutes >= c.opensAt;
}

/** Parses "10:30" / "11:30 AM" schedule labels (all morning) into minutes. */
export function scheduleMinutes(label: string): number {
  const m = /(\d{1,2}):(\d{2})/.exec(label);
  if (!m) return 0;
  let h = Number(m[1]);
  if (/PM/i.test(label) && h < 12) h += 12;
  return h * 60 + Number(m[2]);
}

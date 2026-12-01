/**
 * Official challenges for the Balkan Passport Challenge.
 *
 * Numbering is intentional: Challenge 5 does not exist. Edit prompts here;
 * every screen, the progress math, and the submissions all read from this file.
 */

import { PLACES, type Place } from './schedule';

export type CategoryId = 'greek' | 'serbian' | 'christmas' | 'culture';

export interface TextField {
  key: string;
  label: string;
  placeholder?: string;
  multiline?: boolean;
  /** Minimum trimmed characters before the challenge can be marked complete. */
  minLength: number;
}

export interface Challenge {
  /** Official number. Do not renumber: 5 is skipped on purpose. */
  number: number;
  category: CategoryId;
  points: number;
  title: string;
  prompt: string;
  kind: 'text' | 'photo';
  fields: TextField[];
  /** All answers in this challenge must be different from each other. */
  distinctAnswers?: boolean;
  hint?: string;
}

export interface Category {
  id: CategoryId;
  name: string;
  /** Short name for tabs and stamps. */
  short: string;
  place: string;
  /** Exact location, shown with an "Open in Maps" link. */
  location?: Place;
  /** Photo of the building in /public/brand. Hidden automatically if the file is missing. */
  photo?: string;
  /** Schedule window shown on the page, e.g. "10:00–10:30 AM". */
  window: string;
  /** Minutes after midnight, America/Chicago. Only used if schedule lock is enabled. */
  opensAt: number;
  intro: string;
  stampLabel: string;
}

export const CATEGORIES: Category[] = [
  {
    id: 'greek',
    name: 'Greek Consulate',
    short: 'Greece',
    place: 'Consulate General of Greece',
    location: PLACES.greekConsulate,
    photo: 'brand/greek-consulate.jpg',
    window: '10:00–10:30 AM',
    opensAt: 10 * 60,
    intro: 'Listen closely during the visit. Two of these answers come straight from what you hear inside.',
    stampLabel: 'Greek Consulate',
  },
  {
    id: 'serbian',
    name: 'Serbian Consulate',
    short: 'Serbia',
    place: 'Consulate General of Serbia',
    location: PLACES.serbianConsulate,
    photo: 'brand/serbian-consulate.jpg',
    window: '10:40–11:00 AM',
    opensAt: 10 * 60 + 40,
    intro: 'Pay attention to how the consulate helps Serbian citizens far from home.',
    stampLabel: 'Serbian Consulate',
  },
  {
    id: 'christmas',
    name: 'Christmas Scavenger Hunt',
    short: 'Christmas',
    place: 'Outdoors, right near the consulates',
    window: '11:00–11:20 AM',
    opensAt: 11 * 60,
    intro: 'Stay with your group and your chaperone. Everything you need is within sight of the consulates.',
    stampLabel: 'Christmas Hunt',
  },
  {
    id: 'culture',
    name: 'Balkan Cultural Challenge',
    short: 'Culture',
    place: 'Anywhere, with your group',
    window: 'Any time before 11:45 AM',
    opensAt: 10 * 60,
    intro: 'Pool what your group knows. Ask each other, ask your chaperone, ask a sponsor.',
    stampLabel: 'Balkan Culture',
  },
];

export const CHALLENGES: Challenge[] = [
  {
    number: 1,
    category: 'greek',
    points: 10,
    title: 'What the consulate does',
    prompt: 'What are two responsibilities of the Greek Consulate?',
    kind: 'text',
    distinctAnswers: true,
    fields: [
      { key: 'a', label: 'First responsibility', minLength: 4 },
      { key: 'b', label: 'Second responsibility', minLength: 4 },
    ],
  },
  {
    number: 2,
    category: 'greek',
    points: 10,
    title: 'Something you learned',
    prompt: 'Write down one interesting fact you learned during the Greek Consulate visit.',
    kind: 'text',
    fields: [{ key: 'a', label: 'Your fact', multiline: true, minLength: 15 }],
  },
  {
    number: 3,
    category: 'serbian',
    points: 10,
    title: 'Serving citizens abroad',
    prompt: 'What is one service the Serbian Consulate provides to Serbian citizens living in the United States?',
    kind: 'text',
    fields: [{ key: 'a', label: 'The service', multiline: true, minLength: 8 }],
  },
  {
    number: 4,
    category: 'serbian',
    points: 10,
    title: 'Something you learned',
    prompt: 'Write down one interesting fact you learned during the Serbian Consulate visit.',
    kind: 'text',
    fields: [{ key: 'a', label: 'Your fact', multiline: true, minLength: 15 }],
  },
  {
    number: 6,
    category: 'christmas',
    points: 10,
    title: 'Three decorations',
    prompt: 'Find three different Christmas decorations in the area and record what they are.',
    kind: 'text',
    distinctAnswers: true,
    hint: 'Be specific: "wreath with red bow on a lamppost" beats "wreath".',
    fields: [
      { key: 'a', label: 'Decoration 1', minLength: 3 },
      { key: 'b', label: 'Decoration 2', minLength: 3 },
      { key: 'c', label: 'Decoration 3', minLength: 3 },
    ],
  },
  {
    number: 7,
    category: 'christmas',
    points: 10,
    title: 'Group photo',
    prompt: 'Take a creative group photo with Christmas decorations in the background.',
    kind: 'photo',
    hint: 'Only your group in the shot. No consulate buildings, security areas, or strangers.',
    fields: [{ key: 'caption', label: 'Caption (optional)', minLength: 0 }],
  },
  {
    number: 8,
    category: 'culture',
    points: 10,
    title: 'Merry Christmas, twice',
    prompt: 'Write "Merry Christmas" in Greek and Serbian.',
    kind: 'text',
    hint: 'Greek or Latin letters both count. Cyrillic or Latin both count for Serbian.',
    fields: [
      { key: 'greek', label: 'In Greek', minLength: 4 },
      { key: 'serbian', label: 'In Serbian', minLength: 4 },
    ],
  },
  {
    number: 9,
    category: 'culture',
    points: 10,
    title: 'Two traditions',
    prompt: 'Name one Christmas tradition from Greece and one from Serbia.',
    kind: 'text',
    fields: [
      { key: 'greek', label: 'From Greece', multiline: true, minLength: 6 },
      { key: 'serbian', label: 'From Serbia', multiline: true, minLength: 6 },
    ],
  },
  {
    number: 10,
    category: 'culture',
    points: 10,
    title: 'Shared roots',
    prompt: 'Identify one cultural tradition shared by Greece, Serbia, and North Macedonia.',
    kind: 'text',
    fields: [{ key: 'a', label: 'The shared tradition', multiline: true, minLength: 8 }],
  },
];

export const TOTAL_POINTS = CHALLENGES.reduce((sum, c) => sum + c.points, 0);

export function challengesIn(category: CategoryId): Challenge[] {
  return CHALLENGES.filter((c) => c.category === category);
}

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function challengeByNumber(n: number): Challenge | undefined {
  return CHALLENGES.find((c) => c.number === n);
}

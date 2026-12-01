export interface Place {
  name: string;
  address: string;
}

export interface ScheduleItem {
  start: string;
  end?: string;
  title: string;
  detail: string;
  kind: 'meet' | 'visit' | 'walk' | 'hunt' | 'regroup' | 'bus' | 'lunch' | 'depart';
  place?: Place;
}

export const PLACES = {
  greekConsulate: { name: 'Consulate General of Greece', address: '650 N. St. Clair St., Chicago, IL 60611' },
  serbianConsulate: { name: 'Consulate General of Serbia', address: '201 E. Ohio St., Suite 200, Chicago, IL 60611' },
  aritzia: { name: 'Aritzia, Michigan Avenue (meeting point)', address: '555 N. Michigan Ave., Chicago, IL 60611' },
  greekIslands: { name: 'Greek Islands Restaurant, Greektown', address: '200 S. Halsted St., Chicago, IL 60661' },
} satisfies Record<string, Place>;

/** Google Maps link for an address. Opens the Maps app or website; no location permission needed. */
export function mapsUrl(place: Place): string {
  const q = `${place.name.replace(/\s*\(.*\)$/, '')}, ${place.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Official excursion schedule, Wednesday, December 9, 2026 (Chicago time). */
export const SCHEDULE: ScheduleItem[] = [
  { start: '8:45 AM', title: 'Meet at Door J', detail: 'Munster High School. Be on time!', kind: 'meet' },
  { start: '9:00 AM', title: 'Buses leave for Chicago', detail: 'From Munster High School', kind: 'bus' },
  { start: '10:00', end: '10:30 AM', title: 'Greek Consulate', detail: 'Visit and Challenges 1–2', kind: 'visit', place: PLACES.greekConsulate },
  { start: '10:30', end: '10:40 AM', title: 'Walk to the Serbian Consulate', detail: 'Stay with your chaperone', kind: 'walk' },
  { start: '10:40', end: '11:00 AM', title: 'Serbian Consulate', detail: 'Visit and Challenges 3–4', kind: 'visit', place: PLACES.serbianConsulate },
  { start: '11:00', end: '11:30 AM', title: 'Outdoor scavenger hunt', detail: 'Challenges 6–7, near the consulates', kind: 'hunt' },
  { start: '11:30', end: '11:45 AM', title: 'Meet at Aritzia', detail: 'On Michigan Ave near Ohio St, level with the Serbian Consulate. Regroup and final scoring', kind: 'regroup', place: PLACES.aritzia },
  { start: '11:45 AM', title: 'Bus to Greektown', detail: 'Passport challenge closes', kind: 'bus' },
  { start: '12:00', end: '1:15 PM', title: 'Lunch at Greek Islands', detail: 'Approximate time, see the menu below', kind: 'lunch', place: PLACES.greekIslands },
  { start: '1:15 PM', title: 'Head back to school', detail: 'Bus to Munster High School', kind: 'depart' },
];

export const EVENT = {
  name: 'Balkan Passport Challenge',
  edition: 'Chicago Christmas Edition',
  dateLong: 'Wednesday, December 9, 2026',
  dateShort: 'December 9, 2026',
  isoDate: '2026-12-09',
  club: 'Munster Balkan Culture Club',
  school: 'Munster High School',
  sponsors: [
    { name: 'Panagiotis Papadopoulos', role: 'Substitute Teacher · Co-Sponsor' },
    { name: 'Koula Amanatidis', role: 'Computer Science & Business Teacher · Co-Sponsor' },
  ],
};

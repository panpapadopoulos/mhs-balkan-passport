/**
 * A decorative "machine readable zone" in the style of a real passport's
 * bottom two lines (44 characters each). Purely ornamental: it shows the
 * holder's first name, the group name and the event date.
 */
const fill = (s: string, len: number) => (s + '<'.repeat(len)).slice(0, len);

function latinize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '<')
    .replace(/^<+|<+$/g, '');
}

export function mrzLines(student: string, group: string, code: string): [string, string] {
  const name = latinize(student) || 'EXPLORER';
  const line1 = fill(`P<MHS<BALKAN<PASSPORT<<${name}`, 44);
  const doc = fill(latinize(code) || 'CHI2026', 9);
  const line2 = fill(`${doc}0USA261209<${latinize(group) || 'GROUP'}<<CHICAGO`, 44);
  return [line1, line2];
}

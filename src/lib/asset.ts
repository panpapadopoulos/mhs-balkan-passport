/**
 * Absolute URL for a file in /public, resolved against the page so it works
 * under any GitHub Pages subpath, including inside CSS custom properties
 * (where a relative url() would resolve against the stylesheet instead).
 */
export function asset(path: string): string {
  return new URL(import.meta.env.BASE_URL + path, document.baseURI).href;
}

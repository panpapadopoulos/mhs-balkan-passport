/**
 * Absolute URL for a file in /public. Public files live at the SITE ROOT,
 * while the passport app is served from /passport/, so paths are resolved
 * against the root, not against the current page. Works on the custom domain
 * (https://munsterbalkanclub.com/) and under a GitHub Pages subpath
 * (https://<user>.github.io/<repo>/), and inside CSS custom properties.
 */
function siteRoot(): string {
  // In a build, bundles live in <root>/assets/, so the root is one level up.
  if (!import.meta.env.DEV) return new URL('../', import.meta.url).href;
  return `${location.origin}/`;
}

const ROOT = siteRoot();

export function asset(path: string): string {
  return new URL(path, ROOT).href;
}

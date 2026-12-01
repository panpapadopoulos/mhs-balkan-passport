import { useEffect, useState } from 'react';

/**
 * Hash routes keep GitHub Pages happy: the server only ever sees index.html,
 * whatever repository subpath the site lives under.
 */
export type Route =
  | { name: 'passport' }
  | { name: 'page'; category: string }
  | { name: 'itinerary' }
  | { name: 'leaderboard' }
  | { name: 'certificate' }
  | { name: 'more' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  switch (parts[0]) {
    case 'page':
      return parts[1] ? { name: 'page', category: parts[1] } : { name: 'passport' };
    case 'itinerary':
    case 'leaderboard':
    case 'certificate':
    case 'more':
      return { name: parts[0] };
    default:
      return { name: 'passport' };
  }
}

export function href(route: Route): string {
  return route.name === 'page' ? `#/page/${route.category}` : `#/${route.name === 'passport' ? '' : route.name}`;
}

export function navigate(route: Route): void {
  const target = href(route);
  if (location.hash !== target) location.hash = target;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

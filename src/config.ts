/**
 * Site configuration. Everything here is compiled into the PUBLIC website,
 * so never put passwords, tokens, or private links in this file.
 *
 * Set values with GitHub repository variables (see README), or a local
 * `.env.local` file during development.
 */

const env = import.meta.env;

/** Public Google Apps Script web app URL (ends in /exec). Empty = local-only mode. */
export const APPS_SCRIPT_URL: string = (env.VITE_APPS_SCRIPT_URL ?? '').trim();

/**
 * When true, each category stays closed until its scheduled time (Chicago time)
 * on the event day. Off by default: sponsors must turn it on deliberately.
 */
export const SCHEDULE_LOCK: boolean = env.VITE_SCHEDULE_LOCK === 'true';

// https only, except a local mock backend during development (npm run mock-backend).
export const backendConfigured = (): boolean =>
  /^https:\/\//.test(APPS_SCRIPT_URL) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(APPS_SCRIPT_URL);

/** Largest photo we send after on-device compression (bytes of JPEG). */
export const MAX_PHOTO_BYTES = 900_000;

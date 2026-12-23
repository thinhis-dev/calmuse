import { FEED_FILTERS, type FeedFilter, type Settings } from './settings.ts';

/** Facebook's chronological feed tabs are `/?filter=<tab>&sk=h_chr`. */
export const CHRONOLOGICAL_SK = 'h_chr';
export const MESSAGES_PATH = '/messages/';
export const SAVED_PATH = '/saved/';
export const SETTINGS_PATH = '/settings';
/** `www` redirects to `web` in some regions; Facebook sends the visitor to the right host. */
export const FACEBOOK_ORIGIN = 'https://www.facebook.com';
export const FACEBOOK_URL_PATTERN = 'https://*.facebook.com/*';
export const ISSUES_URL = 'https://github.com/thinhis-dev/calmuse/issues';

export function feedPath(filter: FeedFilter): string {
  return `/?filter=${filter}&sk=${CHRONOLOGICAL_SK}`;
}

/** The feed Home should open, or null for Facebook's own Home. */
export function homeFeedPath(settings: Settings): string | null {
  if (settings.homeFeed === 'facebook') return null;
  return feedPath(settings.homeFeed === 'last' ? settings.feedFilter : settings.homeFeed);
}

export const HOME_PATHS: readonly string[] = ['/', '/home.php'];

/** Sections that show the interstitial. Each pattern matches the path only. */
export const BLOCKED_PATH_PATTERNS: readonly RegExp[] = [
  /^\/reels?(\/|$)/,
  /^\/marketplace(\/|$)/,
  /^\/gaming(\/|$)/,
  /^\/watch(\/|$)/,
];

export function isFacebookUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && (hostname === 'facebook.com' || hostname.endsWith('.facebook.com'));
  } catch {
    return false;
  }
}

export function isBlockedPath(pathname: string): boolean {
  return BLOCKED_PATH_PATTERNS.some((re) => re.test(pathname));
}

/**
 * The one video a URL opens (`/reel/<id>`, `/watch/?v=<id>`), or null for the endless
 * sections around it (`/reel/`, `/watch/`, `/reel/hashtag/`).
 */
export function singleVideo(url: URL): string | null {
  const reel = /^\/reels?\/(\d+)\/?$/.exec(url.pathname)?.[1];
  if (reel) return reel;
  return /^\/watch(\/live)?\/?$/.test(url.pathname) ? url.searchParams.get('v') : null;
}

export function isHomePath(pathname: string): boolean {
  return HOME_PATHS.includes(pathname);
}

/** The feed tab a URL shows, or null when it is not a chronological feed tab. Ignores `_rdc`/`_rdr` and other keys. */
export function chronologicalFilter(url: URL): FeedFilter | null {
  if (!isHomePath(url.pathname) || url.searchParams.get('sk') !== CHRONOLOGICAL_SK) return null;
  const filter = url.searchParams.get('filter') as FeedFilter | null;
  return filter && FEED_FILTERS.includes(filter) ? filter : null;
}

/** True for Home (`/` or `/home.php`) that is not already a chronological tab. */
export function isUnfilteredHome(url: URL): boolean {
  return isHomePath(url.pathname) && url.searchParams.get('sk') !== CHRONOLOGICAL_SK;
}

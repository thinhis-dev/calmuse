import type { FeedFilter, Settings } from '../shared/settings.ts';
import { chronologicalFilter, feedPath, isUnfilteredHome } from '../shared/urls.ts';
import { log } from './log.ts';
import { HOME_TAB } from './selectors.ts';

/** sessionStorage keys: the redirect state lasts for the browser tab's session. */
export const REDIRECT_OFF_KEY = 'calmuse:redirect-off';
export const REDIRECT_PENDING_KEY = 'calmuse:redirect-pending';
/** The chronological feed must show a post within this time, or the redirect turns itself off. */
export const FEED_LOAD_TIMEOUT_MS = 5000;
/** Landing on plain Home again this soon after a redirect means Facebook sent us back. */
export const BOUNCE_WINDOW_MS = 10_000;
const ORIGINAL_HREF = 'data-cm-home-href';

/** Where Home should go instead, or null to leave the URL alone. */
export function redirectTarget(url: URL, settings: Settings): string | null {
  if (!settings.friendsFeed || !isUnfilteredHome(url)) return null;
  return feedPath(settings.feedFilter);
}

export interface FriendsFeedDeps {
  getSettings: () => Settings;
  rememberFilter: (filter: FeedFilter) => void;
  hasFeed: () => boolean;
  navigate: (path: string) => void;
  session: Storage;
  now?: () => number;
}

/**
 * Sends Home to the last chosen chronological feed tab (Friends by default).
 * Guards: at most one redirect per page load, and the redirect switches itself off
 * for the session when Facebook bounces back or the feed does not load.
 */
export class FriendsFeed {
  private redirected = false;
  private landingTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly deps: FriendsFeedDeps;
  private readonly now: () => number;

  constructor(deps: FriendsFeedDeps) {
    this.deps = deps;
    this.now = deps.now ?? Date.now;
  }

  /** Call at document_start and on every route change. Returns true when it navigated away. */
  onRoute(url: URL): boolean {
    const settings = this.deps.getSettings();
    const filter = chronologicalFilter(url);
    if (filter) {
      this.confirmLanding();
      if (filter !== settings.feedFilter) this.deps.rememberFilter(filter);
      return false;
    }
    const target = redirectTarget(url, settings);
    if (!target || this.redirected || this.isOff()) return false;
    if (this.bouncedBack()) {
      this.turnOff('Facebook sent Home back to the main feed');
      return false;
    }
    this.redirected = true;
    this.safeSet(REDIRECT_PENDING_KEY, String(this.now()));
    this.deps.navigate(target);
    return true;
  }

  isOff(): boolean {
    return this.safeGet(REDIRECT_OFF_KEY) === '1';
  }

  /** Points the Home tab at the chosen feed (or restores it), so a click goes straight there. */
  syncHomeTab(doc: Document = document): void {
    const tab = doc.querySelector<HTMLAnchorElement>(HOME_TAB);
    if (!tab) return;
    const settings = this.deps.getSettings();
    if (!tab.hasAttribute(ORIGINAL_HREF)) tab.setAttribute(ORIGINAL_HREF, tab.getAttribute('href') ?? '/');
    const href = settings.friendsFeed && !this.isOff() ? feedPath(settings.feedFilter) : tab.getAttribute(ORIGINAL_HREF)!;
    if (tab.getAttribute('href') !== href) tab.setAttribute('href', href);
  }

  private bouncedBack(): boolean {
    const pending = Number(this.safeGet(REDIRECT_PENDING_KEY));
    return pending > 0 && this.now() - pending < BOUNCE_WINDOW_MS;
  }

  private confirmLanding(): void {
    if (!this.safeGet(REDIRECT_PENDING_KEY) || this.landingTimer) return;
    const started = this.now();
    const check = () => {
      if (this.deps.hasFeed()) {
        this.landingTimer = undefined;
        this.safeRemove(REDIRECT_PENDING_KEY);
      } else if (this.now() - started >= FEED_LOAD_TIMEOUT_MS) {
        this.landingTimer = undefined;
        this.turnOff(`no feed post appeared within ${FEED_LOAD_TIMEOUT_MS / 1000} s`);
      } else {
        this.landingTimer = setTimeout(check, 250);
      }
    };
    this.landingTimer = setTimeout(check, 250);
  }

  private turnOff(reason: string): void {
    this.safeSet(REDIRECT_OFF_KEY, '1');
    this.safeRemove(REDIRECT_PENDING_KEY);
    log.warn(`Friends feed redirect turned off for this session: ${reason}.`);
  }

  private safeGet(key: string): string | null {
    try {
      return this.deps.session.getItem(key);
    } catch {
      return null;
    }
  }

  private safeRemove(key: string): void {
    try {
      this.deps.session.removeItem(key);
    } catch {
      // Storage blocked: nothing to clear.
    }
  }

  private safeSet(key: string, value: string): void {
    try {
      this.deps.session.setItem(key, value);
    } catch {
      // Without storage the per-load guard still prevents loops.
    }
  }
}

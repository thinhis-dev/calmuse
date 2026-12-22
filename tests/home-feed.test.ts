import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  BOUNCE_WINDOW_MS,
  FEED_LOAD_TIMEOUT_MS,
  HomeFeedRedirect,
  redirectTarget,
  REDIRECT_OFF_KEY,
  REDIRECT_PENDING_KEY,
} from '../src/content/home-feed.ts';
import { DEFAULT_SETTINGS, type FeedFilter, type Settings } from '../src/shared/settings.ts';

const u = (path: string) => new URL(path, 'https://web.facebook.com');
const base = (): Settings => structuredClone(DEFAULT_SETTINGS) as Settings;

describe('redirectTarget', () => {
  it('sends plain Home to the chosen feed', () => {
    expect(redirectTarget(u('/'), base())).toBe('/?filter=all&sk=h_chr');
    expect(redirectTarget(u('/?_rdc=1&_rdr'), { ...base(), homeFeed: 'groups' })).toBe('/?filter=groups&sk=h_chr');
  });

  it('ignores the last tab used unless the user asked for it', () => {
    expect(redirectTarget(u('/'), { ...base(), feedFilter: 'pages' })).toBe('/?filter=all&sk=h_chr');
    expect(redirectTarget(u('/'), { ...base(), homeFeed: 'last', feedFilter: 'pages' })).toBe('/?filter=pages&sk=h_chr');
  });

  it('leaves tabs, other pages and a disabled setting alone', () => {
    expect(redirectTarget(u('/?filter=all&sk=h_chr'), base())).toBeNull();
    expect(redirectTarget(u('/groups/'), base())).toBeNull();
    expect(redirectTarget(u('/'), { ...base(), homeFeed: 'facebook' })).toBeNull();
  });
});

describe('HomeFeedRedirect', () => {
  let now = 1_000_000;
  let settings: Settings;
  let navigate: Mock<(path: string) => void>;
  let rememberFilter: Mock<(filter: FeedFilter) => void>;
  let hasFeed: boolean;

  const make = () =>
    new HomeFeedRedirect({
      getSettings: () => settings,
      rememberFilter,
      hasFeed: () => hasFeed,
      navigate,
      session: sessionStorage,
      now: () => now,
    });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    sessionStorage.clear();
    settings = base();
    navigate = vi.fn<(path: string) => void>();
    rememberFilter = vi.fn<(filter: FeedFilter) => void>();
    hasFeed = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('redirects Home at most once per page load', () => {
    const feed = make();
    expect(feed.onRoute(u('/'))).toBe(true);
    expect(feed.onRoute(u('/'))).toBe(false);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/?filter=all&sk=h_chr');
  });

  it('confirms a landing once a feed post appears', () => {
    make().onRoute(u('/'));
    const landed = make();
    landed.onRoute(u('/?filter=all&sk=h_chr'));
    hasFeed = true;
    vi.advanceTimersByTime(300);
    expect(sessionStorage.getItem(REDIRECT_PENDING_KEY)).toBeNull();
    expect(landed.isOff()).toBe(false);
  });

  it('turns itself off when the feed does not load in time', () => {
    make().onRoute(u('/'));
    const landed = make();
    landed.onRoute(u('/?filter=all&sk=h_chr'));
    for (let t = 0; t <= FEED_LOAD_TIMEOUT_MS; t += 250) {
      now += 250;
      vi.advanceTimersByTime(250);
    }
    expect(sessionStorage.getItem(REDIRECT_OFF_KEY)).toBe('1');
    const next = make();
    expect(next.onRoute(u('/'))).toBe(false);
  });

  it('turns itself off when Facebook bounces Home back right after a redirect', () => {
    make().onRoute(u('/'));
    now += BOUNCE_WINDOW_MS / 2;
    const bounced = make();
    expect(bounced.onRoute(u('/'))).toBe(false);
    expect(bounced.isOff()).toBe(true);
  });

  it('redirects again later in the session once a landing was confirmed', () => {
    make().onRoute(u('/'));
    const landed = make();
    landed.onRoute(u('/?filter=all&sk=h_chr'));
    hasFeed = true;
    vi.advanceTimersByTime(300);
    now += 60_000;
    expect(make().onRoute(u('/'))).toBe(true);
  });

  it('remembers the tab the user picks, but not the one it already uses', () => {
    const feed = make();
    feed.onRoute(u('/?filter=all&sk=h_chr'));
    expect(rememberFilter).not.toHaveBeenCalled();
    feed.onRoute(u('/?filter=groups&sk=h_chr'));
    expect(rememberFilter).toHaveBeenCalledWith('groups');
  });

  it('works without session storage', () => {
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } } as unknown as Storage;
    const feed = new HomeFeedRedirect({ getSettings: () => settings, rememberFilter, hasFeed: () => true, navigate, session: broken });
    expect(feed.onRoute(u('/'))).toBe(true);
    expect(feed.onRoute(u('/'))).toBe(false);
  });

  describe('Home tab', () => {
    beforeEach(() => {
      document.body.innerHTML = '<div role="banner"><div role="navigation" aria-label="Facebook"><a aria-label="Home" href="/">Home</a></div></div>';
    });
    const tab = () => document.querySelector('a[aria-label="Home"]')!;

    it('points at the chosen feed and restores the original link when switched off', () => {
      const feed = make();
      feed.syncHomeTab();
      expect(tab().getAttribute('href')).toBe('/?filter=all&sk=h_chr');
      settings = { ...settings, homeFeed: 'facebook' };
      feed.syncHomeTab();
      expect(tab().getAttribute('href')).toBe('/');
    });

    it('restores the link when the redirect turned itself off', () => {
      sessionStorage.setItem(REDIRECT_OFF_KEY, '1');
      make().syncHomeTab();
      expect(tab().getAttribute('href')).toBe('/');
    });
  });
});

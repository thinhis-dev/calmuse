import { afterEach, describe, expect, it, vi } from 'vitest';
import { POLL_MS, watchRoute } from '../src/content/router.ts';
import { chronologicalFilter, feedPath, isBlockedPath, isFacebookUrl, isUnfilteredHome } from '../src/shared/urls.ts';

const u = (path: string) => new URL(path, 'https://web.facebook.com');

describe('path matching', () => {
  it('blocks Reels, Marketplace, Gaming and Watch, and nothing that only starts alike', () => {
    for (const p of ['/reel/123', '/reel/?s=tab', '/reels/', '/reels', '/marketplace', '/marketplace/item/1', '/gaming/play/', '/watch', '/watch/?v=1']) {
      expect(isBlockedPath(p), p).toBe(true);
    }
    for (const p of ['/', '/groups/', '/messages/', '/reelsomething', '/watchlist', '/marketplaces', '/profile/reel']) {
      expect(isBlockedPath(p), p).toBe(false);
    }
  });

  it('reads the chronological tab and ignores the www→web redirect keys', () => {
    expect(chronologicalFilter(u('/?filter=friends&sk=h_chr'))).toBe('friends');
    expect(chronologicalFilter(u('/?filter=groups&sk=h_chr&_rdc=1&_rdr'))).toBe('groups');
    expect(chronologicalFilter(u('/?filter=friends'))).toBeNull();
    expect(chronologicalFilter(u('/?filter=unknown&sk=h_chr'))).toBeNull();
    expect(chronologicalFilter(u('/groups/?filter=friends&sk=h_chr'))).toBeNull();
  });

  it('knows plain Home from a chronological tab', () => {
    expect(isUnfilteredHome(u('/'))).toBe(true);
    expect(isUnfilteredHome(u('/?_rdc=1&_rdr'))).toBe(true);
    expect(isUnfilteredHome(u('/home.php'))).toBe(true);
    expect(isUnfilteredHome(u('/?filter=all&sk=h_chr'))).toBe(false);
    expect(isUnfilteredHome(u('/groups/'))).toBe(false);
  });

  it('builds feed paths', () => {
    expect(feedPath('friends')).toBe('/?filter=friends&sk=h_chr');
  });

  it('recognizes Facebook URLs only', () => {
    expect(isFacebookUrl('https://web.facebook.com/')).toBe(true);
    expect(isFacebookUrl('https://facebook.com/x')).toBe(true);
    expect(isFacebookUrl('https://notfacebook.com/')).toBe(false);
    expect(isFacebookUrl('http://www.facebook.com/')).toBe(false);
    expect(isFacebookUrl('chrome://extensions')).toBe(false);
    expect(isFacebookUrl(undefined)).toBe(false);
  });
});

describe('watchRoute', () => {
  afterEach(() => vi.useRealTimers());

  function fakeWindow(withNavigation: boolean) {
    const listeners = new Map<string, () => void>();
    const navListeners = new Set<() => void>();
    const win = {
      location: { href: 'https://web.facebook.com/' },
      addEventListener: (t: string, l: () => void) => listeners.set(t, l),
      removeEventListener: (t: string) => listeners.delete(t),
      setInterval: (fn: () => void, ms: number) => setInterval(fn, ms),
      clearInterval: (id: number) => clearInterval(id),
      navigation: withNavigation
        ? { addEventListener: (_t: string, l: () => void) => navListeners.add(l), removeEventListener: (_t: string, l: () => void) => navListeners.delete(l) }
        : undefined,
    };
    return { win: win as unknown as Window, listeners, navListeners, go: (href: string) => (win.location.href = href) };
  }

  it('reports navigations through the Navigation API, once per URL', () => {
    const { win, navListeners, go } = fakeWindow(true);
    const cb = vi.fn();
    const stop = watchRoute(cb, win);
    go('https://web.facebook.com/reel/1');
    navListeners.forEach((l) => l());
    navListeners.forEach((l) => l());
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb.mock.calls[0]![0].pathname).toBe('/reel/1');
    stop();
    expect(navListeners.size).toBe(0);
  });

  it('falls back to polling, and catches back/forward', () => {
    vi.useFakeTimers();
    const { win, listeners, go } = fakeWindow(false);
    const cb = vi.fn();
    const stop = watchRoute(cb, win);
    go('https://web.facebook.com/marketplace');
    vi.advanceTimersByTime(POLL_MS);
    expect(cb).toHaveBeenCalledTimes(1);
    go('https://web.facebook.com/');
    listeners.get('popstate')!();
    expect(cb).toHaveBeenCalledTimes(2);
    stop();
    go('https://web.facebook.com/watch');
    vi.advanceTimersByTime(POLL_MS * 2);
    expect(cb).toHaveBeenCalledTimes(2);
  });
});

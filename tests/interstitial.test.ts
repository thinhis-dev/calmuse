import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { ATTR_BLOCKED, Interstitial, OVERLAY_ID, shouldBlock } from '../src/content/interstitial.ts';
import { interceptMessenger } from '../src/content/messenger.ts';
import { DEFAULT_SETTINGS, type Settings } from '../src/shared/settings.ts';

const base = (): Settings => structuredClone(DEFAULT_SETTINGS) as Settings;
const overlay = () => document.getElementById(OVERLAY_ID);
const button = (text: string) => [...overlay()!.querySelectorAll('button')].find((b) => b.textContent === text)!;

describe('shouldBlock', () => {
  it('blocks listed sections unless switched off or allowed', () => {
    expect(shouldBlock('/reel/1', base(), null)).toBe(true);
    expect(shouldBlock('/reel/1', { ...base(), blockPages: false }, null)).toBe(false);
    expect(shouldBlock('/reel/1', base(), '/reel/1')).toBe(false);
    expect(shouldBlock('/', base(), null)).toBe(false);
  });
});

describe('Interstitial', () => {
  let goToFeed: Mock<() => void>;
  let screen: Interstitial;

  beforeEach(() => {
    // Hide the previous test's screen so its listeners go with it.
    screen?.update('/', base());
    document.body.innerHTML = '<video></video>';
    goToFeed = vi.fn<() => void>();
    screen = new Interstitial(goToFeed);
  });

  afterEach(() => screen.update('/', base()));

  it('covers a blocked page, locks scrolling and focuses the first action', () => {
    screen.update('/marketplace', base());
    expect(overlay()).not.toBeNull();
    expect(overlay()!.getAttribute('role')).toBe('dialog');
    expect(document.documentElement.hasAttribute(ATTR_BLOCKED)).toBe(true);
    expect(document.activeElement).toBe(button('Back to feed'));
    // The page underneath stays.
    expect(document.querySelector('video')).not.toBeNull();
  });

  it('holds videos paused while shown', () => {
    const video = document.querySelector('video')!;
    const pause = vi.spyOn(video, 'pause').mockImplementation(() => {});
    screen.update('/reel/1', base());
    expect(pause).toHaveBeenCalled();
    pause.mockClear();
    video.dispatchEvent(new Event('play'));
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it('keeps focus inside the overlay and keeps keys from the page', () => {
    document.body.insertAdjacentHTML('beforeend', '<button id="page-button">Next reel</button>');
    const pageKeys = vi.fn<(e: Event) => void>();
    document.addEventListener('keydown', pageKeys);
    screen.update('/reel/1', base());
    document.getElementById('page-button')!.focus();
    expect(document.activeElement).toBe(button('Back to feed'));
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    expect(pageKeys).not.toHaveBeenCalled();
    screen.update('/', base());
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    expect(pageKeys).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', pageKeys);
  });

  it('"Back to feed" goes to the feed', () => {
    screen.update('/gaming/play/', base());
    button('Back to feed').click();
    expect(goToFeed).toHaveBeenCalledTimes(1);
  });

  it('"Continue anyway" allows the path until the route changes', () => {
    history.replaceState(null, '', '/reel/1');
    screen.update('/reel/1', base());
    button('Continue anyway').click();
    expect(overlay()).toBeNull();
    expect(document.documentElement.hasAttribute(ATTR_BLOCKED)).toBe(false);
    screen.update('/reel/1', base());
    expect(overlay()).toBeNull();
    screen.update('/', base());
    screen.update('/reel/1', base());
    expect(overlay()).not.toBeNull();
  });

  it('goes away when the setting is switched off, with no reload', () => {
    screen.update('/watch', base());
    screen.update('/watch', { ...base(), blockPages: false });
    expect(overlay()).toBeNull();
  });

  it('never adds a second overlay', () => {
    screen.update('/watch', base());
    screen.update('/watch/', base());
    expect(document.querySelectorAll(`#${OVERLAY_ID}`)).toHaveLength(1);
  });
});

describe('interceptMessenger', () => {
  let open: Mock<() => void>;
  let enabled: boolean;
  let stop: () => void;
  let pageHandler: Mock<(e: Event) => void>;

  beforeEach(() => {
    stop?.();
    document.body.innerHTML = '<div role="banner"><div role="button" aria-label="Messenger"><svg></svg></div><div role="button" aria-label="Notifications"></div></div>';
    open = vi.fn<() => void>();
    enabled = true;
    pageHandler = vi.fn<(e: Event) => void>();
    stop = interceptMessenger(() => enabled, open);
    // Facebook's own handler, registered after Calmuse's.
    document.addEventListener('click', pageHandler);
    document.addEventListener('mousedown', pageHandler);
  });

  const messenger = () => document.querySelector('[aria-label="Messenger"] svg')!;

  it('opens the Messages page instead of reaching Facebook', () => {
    messenger().dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    messenger().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(pageHandler).not.toHaveBeenCalled();
  });

  it('works with Enter on the focused button', () => {
    messenger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('leaves other buttons and a disabled setting alone', () => {
    document.querySelector('[aria-label="Notifications"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    enabled = false;
    messenger().dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(open).not.toHaveBeenCalled();
    expect(pageHandler).toHaveBeenCalledTimes(2);
  });
});

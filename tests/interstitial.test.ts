import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { ATTR_BLOCKED, Interstitial, OVERLAY_ID } from '../src/content/interstitial.ts';
import { interceptMessenger } from '../src/content/messenger.ts';
import { DEFAULT_SETTINGS, type Settings } from '../src/shared/settings.ts';
import { fixture } from './helpers/fixtures.ts';

const base = (): Settings => structuredClone(DEFAULT_SETTINGS) as Settings;
const at = (path: string) => new URL(path, 'https://www.facebook.com');
const overlay = () => document.getElementById(OVERLAY_ID);
const button = (text: string) => [...overlay()!.querySelectorAll('button')].find((b) => b.textContent === text)!;

describe('Interstitial', () => {
  let goToFeed: Mock<() => void>;
  let screen: Interstitial;

  beforeEach(() => {
    // Hide the previous test's screen so its listeners go with it.
    screen?.update(at('/'), base());
    document.body.innerHTML = '<video></video>';
    goToFeed = vi.fn<() => void>();
    screen = new Interstitial(goToFeed);
  });

  afterEach(() => screen.update(at('/'), base()));

  it('covers a blocked page, locks scrolling and focuses the first action', () => {
    screen.update(at('/marketplace'), base());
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
    screen.update(at('/reel/'), base());
    expect(pause).toHaveBeenCalled();
    pause.mockClear();
    video.dispatchEvent(new Event('play'));
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it('keeps focus inside the overlay and keeps keys from the page', () => {
    document.body.insertAdjacentHTML('beforeend', '<button id="page-button">Next reel</button>');
    const pageKeys = vi.fn<(e: Event) => void>();
    document.addEventListener('keydown', pageKeys);
    screen.update(at('/reel/'), base());
    document.getElementById('page-button')!.focus();
    expect(document.activeElement).toBe(button('Back to feed'));
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    expect(pageKeys).not.toHaveBeenCalled();
    screen.update(at('/'), base());
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    expect(pageKeys).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', pageKeys);
  });

  it('"Back to feed" goes to the feed', () => {
    screen.update(at('/gaming/play/'), base());
    button('Back to feed').click();
    expect(goToFeed).toHaveBeenCalledTimes(1);
  });

  it('"Continue anyway" allows the page until the route changes', () => {
    screen.update(at('/marketplace/'), base());
    button('Continue anyway').click();
    expect(overlay()).toBeNull();
    expect(document.documentElement.hasAttribute(ATTR_BLOCKED)).toBe(false);
    screen.update(at('/marketplace/'), base());
    expect(overlay()).toBeNull();
    screen.update(at('/'), base());
    screen.update(at('/marketplace/'), base());
    expect(overlay()).not.toBeNull();
  });

  it('allows one opened video, asks at the next, and lets each be chosen', () => {
    screen.update(at('/?filter=all&sk=h_chr'), base());
    screen.update(at('/reel/1'), base());
    expect(overlay()).toBeNull();
    screen.update(at('/reel/1/?s=x'), base());
    expect(overlay()).toBeNull();
    screen.update(at('/reel/2'), base());
    expect(overlay()!.textContent).toContain('Keep scrolling videos?');
    button('Watch this one').click();
    screen.update(at('/reel/2'), base());
    expect(overlay()).toBeNull();
    screen.update(at('/reel/3'), base());
    expect(overlay()).not.toBeNull();
    // Back in the feed, opening another video is a new choice.
    screen.update(at('/'), base());
    screen.update(at('/reel/3'), base());
    expect(overlay()).toBeNull();
  });

  it.each(['/reel/?s=tab', '/watch/', '/reel/hashtag/?q=x'])('keeps %s blocked when Facebook turns it into a video', (path) => {
    screen.update(at(path), base());
    expect(overlay()).not.toBeNull();
    screen.update(at('/reel/9'), base());
    expect(overlay()).not.toBeNull();
  });

  it('tells Watch videos apart by their v parameter', () => {
    screen.update(at('/watch/?v=1'), base());
    expect(overlay()).toBeNull();
    screen.update(at('/watch/?v=2'), base());
    expect(overlay()).not.toBeNull();
  });

  it('goes away when the setting is switched off, with no reload', () => {
    screen.update(at('/watch'), base());
    screen.update(at('/watch'), { ...base(), blockPages: false });
    expect(overlay()).toBeNull();
  });

  it('never adds a second overlay', () => {
    screen.update(at('/watch'), base());
    screen.update(at('/watch/'), base());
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
    document.body.innerHTML = fixture('top-bar');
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

  it('still opens it when the label holds an unread count', () => {
    const icon = messenger();
    for (const button of document.querySelectorAll('[aria-label="Messenger"]')) button.setAttribute('aria-label', 'Messenger, 1 unread');
    icon.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(open).toHaveBeenCalledTimes(1);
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

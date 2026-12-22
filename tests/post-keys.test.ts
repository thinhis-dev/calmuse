import { describe, expect, it, vi } from 'vitest';
import { JUMP_MARGIN, jumpDistance, watchPostKeys } from '../src/content/post-keys.ts';

describe('jumpDistance', () => {
  const at = (...offsets: number[]) => offsets.map((o) => o + JUMP_MARGIN);
  it('goes to the nearest post in each direction, skipping the current one', () => {
    expect(jumpDistance(at(-900, 0, 700, 1500), 1)).toBe(700);
    expect(jumpDistance(at(-1800, -900, 0, 700), -1)).toBe(-900);
  });
  it('goes back to the start of a post that is partly read', () => {
    expect(jumpDistance(at(-900, -300, 700), -1)).toBe(-300);
  });
  it('stops at both ends', () => {
    expect(jumpDistance(at(-900, 0), 1)).toBeNull();
    expect(jumpDistance(at(0, 700), -1)).toBeNull();
    expect(jumpDistance([], 1)).toBeNull();
  });
});

describe('watchPostKeys', () => {
  it('scrolls to visible posts only, and leaves typing and shortcuts alone', () => {
    document.body.innerHTML = `<input id="field"><div data-cm-hidden="sponsored"><div aria-posinset="1" data-focus="feed_story"></div></div><div aria-posinset="2" data-focus="feed_story"></div>`;
    const [hiddenPost, post] = document.querySelectorAll('[data-focus="feed_story"]');
    hiddenPost!.getBoundingClientRect = () => ({ top: 200 }) as DOMRect;
    post!.getBoundingClientRect = () => ({ top: 500 }) as DOMRect;
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    let active = true;
    watchPostKeys(() => active);
    const press = (target: Element, init: KeyboardEventInit) => target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, composed: true, ...init }));

    press(document.body, { key: 'j' });
    expect(scrollBy).toHaveBeenCalledWith({ top: 500 - JUMP_MARGIN });
    scrollBy.mockClear();
    press(document.getElementById('field')!, { key: 'j' });
    press(document.body, { key: 'j', ctrlKey: true });
    active = false;
    press(document.body, { key: 'j' });
    expect(scrollBy).not.toHaveBeenCalled();
  });
});

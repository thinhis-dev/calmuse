import { describe, expect, it, vi } from 'vitest';
import { returnToReading } from '../src/content/return-to-reading.ts';

function nav(paths: [path: string, sameDocument: boolean][], index = paths.length - 1) {
  const entries = paths.map(([path, sameDocument], i) => ({ url: `https://www.facebook.com${path}`, sameDocument, index: i, key: `k${i}` }));
  const traverseTo = vi.fn<(key: string) => void>();
  return { traverseTo, nav: { currentEntry: entries[index], entries: () => entries, traverseTo } as unknown as Navigation };
}

describe('returnToReading', () => {
  it('goes back to the last page outside the blocked sections', () => {
    const { nav: n, traverseTo } = nav([['/', true], ['/groups/1', true], ['/reel/1', true], ['/reel/2', true]]);
    expect(returnToReading(n)).toBe(true);
    expect(traverseTo).toHaveBeenCalledExactlyOnceWith('k1');
  });

  it('ignores pages ahead in history', () => {
    const { nav: n, traverseTo } = nav([['/', true], ['/reel/1', true], ['/groups/1', true]], 1);
    expect(returnToReading(n)).toBe(true);
    expect(traverseTo).toHaveBeenCalledWith('k0');
  });

  it('declines when the page is gone, or there is none', () => {
    const reloaded = nav([['/', false], ['/reel/1', true]]);
    expect(returnToReading(reloaded.nav)).toBe(false);
    expect(reloaded.traverseTo).not.toHaveBeenCalled();
    expect(returnToReading(nav([['/reel/1', true]]).nav)).toBe(false);
    expect(returnToReading(undefined)).toBe(false);
  });
});

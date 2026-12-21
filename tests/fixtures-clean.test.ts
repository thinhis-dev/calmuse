import { describe, expect, it } from 'vitest';
import { fixture, fixtureNames } from './helpers/fixtures.ts';

/**
 * Fixtures are sanitized snapshots of live Facebook pages. This guards against
 * personal data ever reaching the repository through them.
 */
describe('fixture privacy', () => {
  const names = fixtureNames();

  it('has fixtures to check', () => {
    expect(names.length).toBeGreaterThan(10);
  });

  for (const name of names) {
    describe(name, () => {
      const html = fixture(name);

      it('has no Facebook CDN image URLs', () => {
        expect(html).not.toMatch(/fbcdn|scontent/i);
      });

      it('has no numeric IDs of 8+ digits', () => {
        expect(html).not.toMatch(/\d{8,}/);
      });

      it('has no __cft__ / __xts__ tracking token values', () => {
        expect(html).not.toMatch(/__(cft|xts)__(\[\d+\]|%5B\d+%5D)=(?!x(&|"|$))/);
      });

      it('has no scripts, inline styles or class names', () => {
        expect(html).not.toMatch(/<script|\sstyle=|\sclass=/i);
      });

      it('keeps only known link hosts', () => {
        const hosts = [...html.matchAll(/href="https:\/\/([^/"]+)/g)].map((m) => m[1]);
        for (const host of hosts) expect(host).toMatch(/^(([a-z]+\.)?facebook\.com|external\.example)$/);
      });
    });
  }
});

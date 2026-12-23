import { describe, expect, it } from 'vitest';
import { sanitizeFixture } from '../scripts/sanitize-fixture.ts';
import { sanitizeHref } from '../src/shared/sanitize.ts';

describe('sanitizeFixture', () => {
  it('replaces names and unknown text, keeps interface strings and counts', () => {
    const out = sanitizeFixture('<div><h4>Jane Doe</h4><h3>People you may know</h3><span>12</span><span>2h</span><span>See more</span></div>');
    expect(out).not.toContain('Jane');
    expect(out).toContain('People you may know');
    expect(out).toContain('>12<');
    expect(out).toContain('>2h<');
    expect(out).toContain('See more');
  });

  it('keeps label shapes and removes the names inside them', () => {
    const out = sanitizeFixture(
      '<div aria-label="Share Jane Doe\'s post, 4 shares"></div><div aria-label="Comment on Jane\'s post, 1 comment"></div><div aria-label="Actions for this post by Jane"></div><div aria-label="Jane Doe player"></div>',
    );
    expect(out).toContain('aria-label="Share Person\'s post, 4 shares"');
    expect(out).toContain('aria-label="Comment on Person\'s post, 1 comment"');
    expect(out).toContain('aria-label="Actions for this post by Person"');
    expect(out).toContain('aria-label="Label"');
    expect(out).not.toContain('Jane');
  });

  it('drops scripts, styles, classes and image sources', () => {
    const out = sanitizeFixture('<div class="x1n2onr6" style="color:red" title="Jane"><script>x()</script><img src="https://scontent.fbcdn.net/a.jpg" alt="Jane"></div>');
    expect(out).toBe('<div><img src="data:,"></div>\n');
  });

  it('accepts JSON-encoded input from agent-browser eval', () => {
    expect(sanitizeFixture(JSON.stringify('<b>Reels</b>'))).toBe('<b>Reels</b>\n');
  });
});

describe('sanitizeHref', () => {
  it('keeps structure, hides people, IDs and tracking tokens', () => {
    expect(sanitizeHref('/groups/123456789/user/987654321/?__cft__[0]=AZabc&__tn__=%2CP-R')).toBe('https://www.facebook.com/groups/1000/user/1000/?__cft__[0]=x&__tn__=%2CP-R');
    expect(sanitizeHref('https://web.facebook.com/jane.doe/posts/pfbid0abc?__tn__=%2CO%2CP-R')).toBe('https://web.facebook.com/person/posts/x?__tn__=%2CO%2CP-R');
    expect(sanitizeHref('https://l.facebook.com/l.php?u=https%3A%2F%2Fshop.example&h=AT0')).toBe('https://l.facebook.com/l.php?u=x&h=x');
    expect(sanitizeHref('https://scontent.xx.fbcdn.net/v/t39/123.jpg?oh=1')).toBe('https://external.example/person/x/x?oh=x');
    expect(sanitizeHref('#SvgWml123')).toBe('#SvgWml123');
  });
});

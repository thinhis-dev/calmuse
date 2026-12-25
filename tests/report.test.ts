import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FeedFilter } from '../src/content/feed-filter.ts';
import { log, recentEvents, remember } from '../src/content/log.ts';
import { allSelectors, buildReport, feedUnits, hooks, repeatedUnknownLabels, type Problem } from '../src/content/report.ts';
import { likelyPick, pickChain, Reporter, REPORTER_ID } from '../src/content/reporter.ts';
import { FEED_STORY } from '../src/content/selectors.ts';
import { sanitizeFixture } from '../scripts/sanitize-fixture.ts';
import { DEFAULT_SETTINGS, type Settings } from '../src/shared/settings.ts';
import { mountPage } from './helpers/fixtures.ts';

const settings = structuredClone(DEFAULT_SETTINGS) as Settings;
const report = (picked: Element | null, problem: Problem = 'shouldBeHidden', s = settings) => buildReport({ problem, picked, settings: s, version: '9.9.9' });
const units = () => [...document.querySelectorAll('.feed-list > *')];

describe('buildReport', () => {
  beforeEach(() => mountPage(['post-friend', 'ad-in-feed', 'pymk-shelf', 'post-group']));

  it('says what the detectors saw in the picked unit, and adds the nearest normal post', () => {
    new FeedFilter(settings).scan();
    const r = report(units()[1]!);
    expect(r.picked).toMatchObject({ decision: 'sponsored', hiddenBy: 'sponsored', hasAuthorMenu: true, adLinkFound: true });
    expect(r.normalPost).toMatchObject({ decision: 'keep', hasAuthorMenu: true, adLinkFound: false });
    expect(r.feed).toEqual({ units: 4, filled: 4, posts: 3, hidden: { sponsored: 1, peopleYouMayKnow: 1 } });
    expect(r.environment.calmuse).toBe('9.9.9');
    expect(r.html.picked).toContain('Actions for this post by Person');
  });

  it('names the hook Facebook removed', () => {
    for (const el of document.querySelectorAll('[aria-posinset]')) el.removeAttribute('aria-posinset');
    expect(report(null).hooks['[aria-posinset]']).toBe('0 on page');
    expect(report(null).hooks['[data-focus="feed_story"]']).toBe('4 on page');
    for (const el of document.querySelectorAll('[data-focus]')) el.removeAttribute('data-focus');
    const r = report(units()[1]!);
    expect(r.hooks['[data-focus="feed_story"]']).toBe('0 on page, 0 in picked');
    expect(r.feed.units).toBe(0);
    // The post next to it is still there to compare with.
    expect(r.html.normalPost).toContain('Actions for this post');
  });

  it('counts every selector in the registry', () => {
    const r = report(null);
    expect(Object.keys(r.selectors)).toEqual(allSelectors());
    expect(allSelectors()).toContain(FEED_STORY);
    expect(hooks(allSelectors())).toContain('[data-ad-rendering-role="profile_name"]');
  });

  it('describes a broken page without a picked element', () => {
    const r = report(null, 'pageBroken');
    expect(r.picked).toBeNull();
    expect(r.html.picked).toBeNull();
    expect(r.html.normalPost).not.toBeNull();
    expect(r.ancestors.length).toBeGreaterThan(0);
    expect(r.landmarks.some((l) => l.includes('role="main"'))).toBe(true);
  });

  it('can be turned into a fixture', () => {
    const text = JSON.stringify(report(units()[1]!));
    expect(sanitizeFixture(text)).toContain('data-focus="feed_story"');
    expect(() => sanitizeFixture(JSON.stringify(report(null)))).toThrow('no picked element');
  });
});

describe('report privacy', () => {
  const SECRETS = ['Jane', 'jane.doe', 'secret', '123456789', 'AZtoken', 'scontent', 'MyFont', 'shop.example'];
  const post = (extra = '') => `<div><div data-focus="feed_story" data-owner="Jane Doe" id="jane.doe">
    <div data-ad-rendering-role="profile_name"><h3><a href="https://www.facebook.com/jane.doe?__cft__[0]=AZtoken&__tn__=-UC">Jane Doe</a></h3></div>
    <div role="button" aria-label="Actions for this post by Jane Doe" title="Jane Doe"></div>
    <img src="https://scontent.example/jane.doe.jpg" alt="Jane Doe on a beach"><textarea>secret draft</textarea>
    <a href="https://l.facebook.com/l.php?u=https%3A%2F%2Fshop.example&h=AZtoken" aria-label="Jane Doe's secret page">secret text</a>
    <a href="/groups/123456789/user/123456789/">Jane</a><!-- secret --><script>secret()</script>${extra}</div></div>`;

  it('leaves out names, text, photos, IDs and tokens, wherever they are', () => {
    document.body.innerHTML = `<div role="banner" aria-label="Jane Doe"></div><div role="main" id="jane.doe"><div aria-label="Jane Doe">${post()}${post()}${post()}${post()}</div></div>`;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    log.warn('unrecognized shelf "Jane Doe"', new Error('no "secret" here'));
    const s = { ...settings, reading: { ...settings.reading, font: 'custom' as const, customFont: 'MyFont' } };
    const text = JSON.stringify(report([...feedUnits(document).keys()][1]!, 'shouldBeHidden', s));
    for (const secret of SECRETS) expect(text, secret).not.toContain(secret);
    expect(text).toContain('"otherAttributes":["alt","data-owner","id","title"]');
    vi.restoreAllMocks();
  });

  it("never writes out a title it does not know: without the author's mark it is the author's name", () => {
    document.body.innerHTML = `<div role="main"><div>${post()}</div></div>`;
    document.querySelector('[data-ad-rendering-role="profile_name"]')!.removeAttribute('data-ad-rendering-role');
    const r = report([...feedUnits(document).keys()][0]!);
    expect(r.picked?.shelfTitle).toBe('8 characters');
  });
});

describe('repeatedUnknownLabels', () => {
  const unit = (author: string, label: string) => {
    const el = document.createElement('div');
    el.innerHTML = `<h3><a>${author}</a></h3><div aria-label="${label}"></div>`;
    return el;
  };

  it('shows a renamed button, without the name in it', () => {
    expect(repeatedUnknownLabels(['Ann Lee', 'Bo Tran', 'Cy Vu'].map((a) => unit(a, `Options for ${a}`)))).toEqual(['Options for Person (3 authors)']);
    // The name in the label is not always written like the author's.
    expect(repeatedUnknownLabels([unit('Ann Lee', 'Options for Ann'), unit('Bo Tran', 'Options for Bo'), unit('Cy Vu', 'Options for Cy')])).toEqual(['Options for … (3 authors)']);
  });

  it('leaves out labels from fewer than three authors, however often they repeat', () => {
    expect(repeatedUnknownLabels(Array.from({ length: 5 }, () => unit('Ann Lee', 'Bo Tran')))).toEqual([]);
    expect(repeatedUnknownLabels([unit('Ann Lee', 'Nguyễn Văn An'), unit('Bo Tran', 'Nguyễn Văn Bình'), unit('Cy Vu', 'Nguyễn Văn Chi')])).toEqual([]);
  });
});

describe('picking', () => {
  it('widens a click to the whole feed unit', () => {
    mountPage(['post-friend', 'ad-in-feed']);
    const chain = pickChain(units()[1]!.querySelector('[aria-label^="Comment on "]')!);
    expect(chain[likelyPick(chain, feedUnits(document).keys())]).toBe(units()[1]);
    expect(chain.some((e) => e.matches('[role="main"]'))).toBe(false);
  });

  it('finds the post by its heading and buttons when no unit is recognized', () => {
    mountPage(['post-friend', 'ad-in-feed']);
    for (const el of document.querySelectorAll('[data-focus]')) el.removeAttribute('data-focus');
    const chain = pickChain(units()[1]!.querySelector('h4 a')!);
    const picked = chain[likelyPick(chain, [])]!;
    expect(units()[1]!.contains(picked)).toBe(true);
    expect(picked.querySelector('h4')).not.toBeNull();
    expect(picked.querySelector('[aria-label^="Comment on "]')).not.toBeNull();
  });
});

describe('Reporter', () => {
  it('opens once, writes a report for the whole page, and leaves nothing behind', () => {
    mountPage(['post-friend']);
    const restorePage = vi.fn();
    const reporter = new Reporter({ getSettings: () => settings, version: () => '9.9.9', restorePage });
    reporter.open();
    reporter.open();
    expect(document.querySelectorAll(`#${REPORTER_ID}`)).toHaveLength(1);
    const root = document.getElementById(REPORTER_ID)!.shadowRoot!;
    root.querySelector<HTMLElement>('[data-problem="pageBroken"]')!.click();
    const text = root.querySelector('textarea')!;
    expect(JSON.parse(text.value)).toMatchObject({ calmuseReport: 1, problem: 'pageBroken' });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.getElementById(REPORTER_ID)).toBeNull();
    expect(text.value).toBe('');
    expect(restorePage).toHaveBeenCalled();
  });
});

describe('recent events', () => {
  it('counts repeats and keeps only the latest twenty', () => {
    for (let i = 0; i < 30; i++) remember('event', i);
    remember('slow feed scan');
    remember('slow feed scan');
    expect(recentEvents()).toHaveLength(20);
    expect(recentEvents().at(-1)).toBe('slow feed scan (2 times)');
    expect(recentEvents()[0]).toBe('event 11');
  });
});

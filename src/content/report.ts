import type { Settings } from '../shared/settings.ts';
import { knownLabel, sanitizedHtml, sanitizeHref } from '../shared/sanitize.ts';
import { normalizeLabel } from '../shared/text.ts';
import { ATTR_HIDDEN } from './apply-settings.ts';
import { detect, isFilled, isPost, shelfTitle, untaggedTrackingLink } from './detectors.ts';
import { resolveUnits } from './feed-filter.ts';
import { en } from './locale/en.ts';
import { recentEvents } from './log.ts';
import * as registry from './selectors.ts';

export type Problem = 'shouldBeHidden' | 'shouldBeShown' | 'pageBroken';

/** A bigger area than this is a wrong pick, and too long to read before sharing. */
const MAX_HTML = 300_000;
/** A label seen under this many different authors is interface text, not a name. */
const MIN_AUTHORS = 3;
/** Hooks Calmuse does not use now, but which show what kind of page this is. */
const EXTRA_HOOKS = ['[aria-posinset]', '[role="feed"]', '[role="article"]', '[data-pagelet]', 'h2', 'h3', 'h4'];
const LANDMARKS = ['banner', 'navigation', 'main', 'complementary', 'region', 'dialog'].map((r) => `[role="${r}"]`).join(', ');
const MAX_LANDMARKS = 40;

/** Every selector in selectors.ts, so a new one is reported without a change here. */
export function allSelectors(): string[] {
  const flatten = (value: unknown): string[] =>
    typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(flatten) : [];
  return [...new Set(flatten({ ...registry }))];
}

/** The single attribute hooks inside the selectors. When Facebook drops one, its count is 0 and names the cause. */
export function hooks(selectors: readonly string[]): string[] {
  return [...new Set([...selectors.flatMap((s) => s.match(/\[[^\]]+\]/g) ?? []), ...EXTRA_HOOKS])];
}

function counts(selectors: readonly string[], page: ParentNode, picked: Element | null): Record<string, string> {
  return Object.fromEntries(
    selectors.map((s) => {
      const inPicked = picked ? picked.querySelectorAll(s).length + (picked.matches(s) ? 1 : 0) : 0;
      return [s, `${page.querySelectorAll(s).length} on page${picked ? `, ${inPicked} in picked` : ''}`];
    }),
  );
}

function box(el: Element): string {
  const { width, height, left, top } = el.getBoundingClientRect();
  return `${Math.round(width)}x${Math.round(height)} at ${Math.round(left)},${Math.round(top)}`;
}

/** The element's own tag with safe attributes, its size and how many children it has. */
function outline(el: Element): string {
  const html = sanitizedHtml(el, { deep: false });
  return `${html.slice(0, html.indexOf('>') + 1) || el.localName} ${box(el)}, ${el.children.length} children`;
}

function ancestors(el: Element): string[] {
  const out: string[] = [];
  for (let e = el.parentElement; e && e !== el.ownerDocument.body && e !== el.ownerDocument.documentElement; e = e.parentElement) out.push(outline(e));
  return out;
}

/** What each detector sees in the element, and what was done with it. */
export function facts(el: Element) {
  const title = shelfTitle(el);
  // On an unrecognized post the title is the author's name, so only known titles are written out.
  const known = title === en.reels || title === en.peopleYouMayKnow;
  return {
    decision: detect(el) ?? 'keep',
    hiddenBy: el.closest(`[${ATTR_HIDDEN}]`)?.getAttribute(ATTR_HIDDEN) ?? 'not hidden by the feed filter',
    filled: isFilled(el),
    hasAuthorMenu: isPost(el),
    shelfTitle: known ? title : title ? `another title, ${title.length} characters` : 'none',
    reelLinks: el.querySelectorAll(registry.REEL_LINK).length,
    trackingLinks: el.querySelectorAll(registry.TRACKING_LINK).length,
    adLinkFound: untaggedTrackingLink(el) !== null,
    size: box(el),
  };
}

/** Each feed unit with the marker the detectors judge. */
export function feedUnits(doc: Document): Map<Element, Element> {
  const main = doc.querySelector(registry.MAIN);
  return resolveUnits(main ? [...main.querySelectorAll(registry.FEED_STORY)] : []);
}

/** The nearest ordinary post, to check that a fix would not hide it too. */
export function normalPostNear(picked: Element | null, units: Map<Element, Element>): Element | null {
  const list = [...units.keys()];
  const at = picked ? list.findIndex((u) => u === picked || u.contains(picked) || picked.contains(u)) : 0;
  const near = list
    .map((unit, i) => ({ unit, distance: Math.abs(i - Math.max(at, 0)) }))
    .filter(({ unit }) => !picked || (unit !== picked && !unit.contains(picked) && !picked.contains(unit)))
    .sort((a, b) => a.distance - b.distance)
    .find(({ unit }) => {
      const marker = units.get(unit)!;
      return isFilled(marker) && isPost(marker) && detect(marker) === null;
    });
  // With no feed units found at all, the element next to it is the best guess.
  return near?.unit ?? (list.length === 0 ? (picked?.nextElementSibling ?? picked?.previousElementSibling ?? null) : null);
}

const authorOf = (unit: Element) => normalizeLabel(unit.querySelector(`:is(${registry.FILLED_UNIT_MARK}) a`)?.textContent);

/**
 * Labels Calmuse does not know, which would show a button Facebook renamed. A label can
 * hold a name, so it is only listed when posts by several different authors share it. The part before
 * a name counts too ("Options for …"): it ends in a lowercase word, which names do not.
 */
export function repeatedUnknownLabels(units: Iterable<Element>): string[] {
  const authors = new Map<string, Set<string>>();
  for (const unit of units) {
    const author = authorOf(unit);
    if (!author) continue;
    for (const el of unit.querySelectorAll('[aria-label]')) {
      const raw = normalizeLabel(el.getAttribute('aria-label'));
      if (!raw || knownLabel(raw) !== null) continue;
      const label = raw.replaceAll(author, 'Person');
      if (label === 'Person') continue;
      const words = label.split(' ');
      const starts = words.slice(1, -1).flatMap((word, i) => (/^\p{Ll}+$/u.test(word) ? [`${words.slice(0, i + 2).join(' ')} …`] : []));
      for (const shape of [label, ...starts]) authors.set(shape, (authors.get(shape) ?? new Set()).add(author));
    }
  }
  const shared = [...authors].filter(([, by]) => by.size >= MIN_AUTHORS);
  // "Options for …" says nothing new next to "Options for Person" from the same posts.
  return shared
    .filter(([shape, by]) => !shape.endsWith(' …') || !shared.some(([other, o]) => other !== shape && other.startsWith(shape.slice(0, -1)) && o.size >= by.size))
    .map(([shape, by]) => `${shape} (${by.size} authors)`);
}

function environment(doc: Document, version: string) {
  const view = doc.defaultView!;
  const { navigator, innerWidth, innerHeight, devicePixelRatio } = view;
  return {
    calmuse: version,
    browser: navigator.userAgent,
    system: (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? 'unknown',
    facebookLanguage: doc.documentElement.lang,
    browserLanguage: navigator.language,
    page: sanitizeHref(view.location.href),
    window: `${innerWidth}x${innerHeight} at ${devicePixelRatio}x`,
  };
}

function html(el: Element | null, dropped: Set<string>): string | null {
  if (!el) return null;
  const out = sanitizedHtml(el, { dropped });
  return out.length > MAX_HTML ? `Left out: ${out.length} characters is too large. Pick a smaller area.` : out;
}

export interface ReportInput {
  problem: Problem;
  /** What the user clicked, already widened to a whole post. Null for a problem with the whole page. */
  picked: Element | null;
  settings: Settings;
  version: string;
}

/** Everything needed to find out why Calmuse got something wrong, with personal data removed. */
export function buildReport({ problem, picked, settings, version }: ReportInput, doc: Document = document) {
  const units = feedUnits(doc);
  const markers = [...units.values()];
  const hidden: Record<string, number> = {};
  for (const el of doc.querySelectorAll(`[${ATTR_HIDDEN}]`)) {
    const rule = el.getAttribute(ATTR_HIDDEN)!;
    hidden[rule] = (hidden[rule] ?? 0) + 1;
  }
  const normal = normalPostNear(picked, units);
  const inside = picked ?? units.keys().next().value ?? doc.querySelector(registry.MAIN);
  const selectors = allSelectors();
  const dropped = new Set<string>();
  const htmlParts = { picked: html(picked, dropped), normalPost: html(normal, dropped) };
  return {
    calmuseReport: 1,
    problem,
    createdAt: new Date().toISOString(),
    environment: environment(doc, version),
    settings: { ...settings, reading: { ...settings.reading, customFont: settings.reading.customFont ? '(set)' : '' } },
    recentEvents: recentEvents(),
    feed: { units: units.size, filled: markers.filter(isFilled).length, posts: markers.filter(isPost).length, hidden },
    picked: picked && facts(units.get(picked) ?? picked),
    normalPost: normal && facts(units.get(normal) ?? normal),
    unknownLabels: repeatedUnknownLabels(units.keys()),
    hooks: counts(hooks(selectors), doc, picked),
    selectors: counts(selectors, doc, picked),
    landmarks: [...doc.querySelectorAll(LANDMARKS)].slice(0, MAX_LANDMARKS).map(outline),
    ancestors: inside ? ancestors(inside) : [],
    otherAttributes: [...dropped].sort(),
    html: htmlParts,
  };
}

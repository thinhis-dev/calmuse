/**
 * Removes personal data from a piece of Facebook's page. Used for test fixtures and for
 * the problem report a user can create.
 *
 * It works by allowlist: only known attributes survive, text and labels survive
 * only when they are known interface strings, and links keep their shape with
 * names, IDs and tracking tokens replaced. Anything unknown becomes a placeholder.
 */
import { normalizeLabel } from './text.ts';

/** Interface strings kept as they are (compared after normalizing whitespace and zero-width characters). */
const KEEP_TEXT = new Set([
  'Reels', 'People you may know', 'Sponsored', 'Suggested for you', 'Follow', 'Add friend', 'Remove',
  'See all', 'See more', 'Like', 'Comment', 'Share', 'Send', 'Reply', 'Most relevant', 'All comments',
  'Create story', 'Photo/video', 'Live video', 'Feeling/activity', 'Log out', 'Settings & privacy',
  'Help & support', 'Display & accessibility', 'Give feedback', 'Home', 'Stories', 'Messenger',
  'Notifications', 'Menu', 'Write a comment…', 'Write a public comment…', 'View more comments',
  'Shared with Public', 'Shared with Friends', 'Friends', 'Groups', 'Pages', 'Favourites', 'Favorites',
  'All', 'Join', 'Visit', 'Learn more', 'Shop now', 'Sign up', 'Install now', 'Book now', 'Watch more',
  'Contacts', 'Group conversations', 'Birthdays', 'Your shortcuts', 'See all reactions', 'Top fan',
  '·', '…', 'and',
]);

/** Text shapes that hold no personal data: counts, durations and timestamps. */
const KEEP_TEXT_PATTERNS = [
  /^[\d.,]+[KkM]?$/,
  /^\d+\s?(s|m|h|d|w|y|min|mins|hr|hrs)$/,
  /^\d+ (comments?|shares?|reactions?|others?|mutual friends?)$/,
  /^View (all )?\d+ (more )?(comments?|replies)$/,
  /^Just now$/,
  /^(Yesterday|Today) at \d{1,2}:\d{2}( [AP]M)?$/,
];

/** aria-label and placeholder shapes. A name inside a kept shape is replaced by "Person". */
const LABEL_RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Share .*post(, [\d.,KM]+ shares?)?$/i, (m) => `Share Person's post${m[1] ?? ''}`],
  [/^Send this to friends or post it on your profile\.?$/, (m) => m[0]],
  [/^React with (\w+)( to .*post)?$/, (m) => `React with ${m[1]}${m[2] ? " to Person's post" : ''}`],
  [/^React to .*post$/, () => "React to Person's post"],
  [/^Comment on .*post(, [\d.,KM]+ comments?)?$/, (m) => `Comment on Person's post${m[1] ?? ''}`],
  [/^(Like|Love|Care|Haha|Wow|Sad|Angry): [\d.,KM]+ (person|people)$/, (m) => m[0]],
  [/^Leave a comment$/, (m) => m[0]],
  [/^Actions for this post( by .*)?$/, (m) => `Actions for this post${m[1] ? ' by Person' : ''}`],
  [/^Hide post by .*$/, () => 'Hide post by Person'],
  [/^Open menu for .*sponsored content$/, () => 'Open menu for Advertiser sponsored content'],
  [/^See who reacted to this$/, (m) => m[0]],
  [/^Like: \d+ (person|people)$/, (m) => m[0]],
  [/^What's on your mind.*$/, () => "What's on your mind?"],
  [/^Write a (public )?comment.*$/, (m) => m[0]],
  [/^Account, your profile$/, (m) => m[0]],
  [/^Your profile$/, (m) => m[0]],
  [/^(Facebook|Facebook menu|Home|Reels|Marketplace|Groups|Gaming|Messenger|Notifications|Shortcuts|Stories|stories tray|New message|Search Facebook|Photo\/video|Live video|Feeling\/activity|Create story|Account controls and settings|Close|Next|Previous|See more|More|Remove|Add friend|Follow|Dismiss|Hide|Like|Comment|Share|Send|Search|Options|Edit|Contacts|Profile|More options)$/, (m) => m[0]],
  [/^(See all|See more|Next|Previous)\b.*$/, (m) => m[1] ?? m[0]],
  [/^Add .* as a friend$/, () => 'Add Person as a friend'],
  [/^Remove .*$/, () => 'Remove Person'],
  [/^Follow .*$/, () => 'Follow Person'],
  [/^Reels? by .*$/, () => 'Reel by Person'],
];

const KEEP_ATTRS = new Set([
  'role', 'hidden', 'aria-hidden', 'aria-posinset', 'aria-setsize', 'aria-level', 'aria-expanded', 'aria-haspopup',
  'aria-current', 'aria-selected', 'aria-checked', 'aria-disabled', 'aria-orientation', 'tabindex',
  'data-focus', 'data-pagelet', 'data-visualcompletion', 'data-ad-rendering-role', 'data-virtualized', 'dir', 'type', 'viewbox', 'd', 'width', 'height',
  'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'fill-rule', 'clip-rule', 'transform', 'preserveaspectratio',
]);

/** First path segments that name a section, not a person or page. */
const SECTION_SEGMENTS = new Set([
  '', 'groups', 'reel', 'reels', 'marketplace', 'watch', 'gaming', 'messages', 'settings', 'photo',
  'photo.php', 'permalink.php', 'story.php', 'stories', 'events', 'hashtag', 'friends', 'profile.php',
  'l.php', 'home.php', 'bookmarks', 'notifications', 'saved', 'memories', 'feeds', 'ads', 'help',
  'privacy', 'policies', 'pages', 'videos', 'watch', 'search', 'posts', 'user', 'permalink', 'photos',
  'play', 'commerce', 'about', 'ad_preferences',
]);

/** Query keys whose values are structural and safe; any other value becomes "x". */
const SAFE_QUERY = new Set(['filter', 'sk', '__tn__', 's', 'ref', 'type', 'set']);

function keepText(raw: string): boolean {
  const t = normalizeLabel(raw);
  return t === '' || KEEP_TEXT.has(t) || KEEP_TEXT_PATTERNS.some((re) => re.test(t));
}

/** A label in its safe form, or null when its shape is not known. */
export function knownLabel(raw: string): string | null {
  const t = normalizeLabel(raw);
  for (const [re, out] of LABEL_RULES) {
    const m = t.match(re);
    if (m) return out(m);
  }
  return null;
}

function sanitizeSegment(seg: string, index: number): string {
  if (/^\d+$/.test(seg)) return '1000';
  if (index === 0) return SECTION_SEGMENTS.has(seg.toLowerCase()) ? seg : 'person';
  return SECTION_SEGMENTS.has(seg.toLowerCase()) ? seg : 'x';
}

export function sanitizeHref(raw: string): string {
  if (raw.startsWith('#')) return /^#SvgWml/.test(raw) || /^#[\w:-]{1,40}$/.test(raw) ? raw : '#x';
  let url: URL;
  try {
    url = new URL(raw, 'https://www.facebook.com');
  } catch {
    return '#';
  }
  const host = url.hostname.endsWith('facebook.com') ? url.hostname : 'external.example';
  const path = url.pathname
    .split('/')
    .map((seg, i) => (i === 0 ? '' : sanitizeSegment(seg, i - 1)))
    .join('/');
  const query = [...url.searchParams.keys()]
    .filter((k, i, keys) => keys.indexOf(k) === i)
    .map((k) => {
      const key = /^__cft__/.test(k) ? '__cft__[0]' : /^[\w[\]]{1,30}$/.test(k) ? k : 'k';
      const value = SAFE_QUERY.has(k) ? (url.searchParams.get(k) ?? '').replace(/\d{5,}/g, '1000') : 'x';
      return `${key}=${encodeURIComponent(value)}`;
    })
    .join('&');
  // l.facebook.com/l.php?u=<target> keeps its shape, with the target removed.
  return `https://${host}${path}${query ? `?${query}` : ''}`;
}

/** Cleans one element's own attributes, in place. */
function sanitizeAttributes(el: Element, dropped?: Set<string>): void {
  for (const attr of [...el.attributes]) {
    const name = attr.name.toLowerCase();
    if (name === 'aria-label' || name === 'placeholder') el.setAttribute(attr.name, knownLabel(attr.value) ?? 'Label');
    else if (name === 'href' || name === 'xlink:href') el.setAttribute(attr.name, sanitizeHref(attr.value));
    else if (name === 'srcset') el.setAttribute(attr.name, '');
    else if (name === 'src' || name === 'poster') el.setAttribute(attr.name, 'data:,');
    else if (/^data-\d{1,2}$/.test(name)) el.setAttribute(attr.name, '');
    else if (!KEEP_ATTRS.has(name)) {
      el.removeAttribute(attr.name);
      dropped?.add(name);
    }
  }
}

/**
 * Sanitizes everything inside the container, in place, and returns its HTML. The names
 * (never the values) of attributes it removed are added to `dropped`.
 */
export function sanitizeChildren(container: Element, dropped?: Set<string>): string {
  container.querySelectorAll('script, style, noscript, link, meta, iframe, title').forEach((el) => el.remove());
  for (const el of container.querySelectorAll('*')) sanitizeAttributes(el, dropped);

  const walker = container.ownerDocument.createTreeWalker(container, 4 /* NodeFilter.SHOW_TEXT */);
  const texts: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
  for (const t of texts) if (!keepText(t.data)) t.data = 'Text';

  return container.innerHTML.replace(/<!--[\s\S]*?-->/g, '');
}

/** A sanitized copy of a live element. The copy is made in a document that never loads images or runs scripts. */
export function sanitizedHtml(el: Element, { deep = true, dropped }: { deep?: boolean; dropped?: Set<string> } = {}): string {
  const inert = el.ownerDocument.implementation.createHTMLDocument('');
  const container = inert.createElement('div');
  container.append(inert.importNode(el, deep));
  return sanitizeChildren(container, dropped);
}

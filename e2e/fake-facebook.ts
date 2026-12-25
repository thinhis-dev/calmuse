import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inAnotherLanguage } from '../tests/helpers/other-language.ts';

const FIXTURES = join(import.meta.dirname, '../tests/fixtures');
export const fixture = (name: string) => readFileSync(join(FIXTURES, `${name}.html`), 'utf8');

export const FEED_UNITS = ['post-friend', 'reels-shelf', 'post-group', 'ad-in-feed', 'pymk-shelf', 'unit-emptied', 'ad-in-feed-carousel', 'post-friends-feed', 'ad-in-feed-text-label'];

/** Records what was visible while the page was still parsing, to prove nothing flashes. */
const PARSE_PROBE = `<script>
  window.__firstPaint = {
    storiesDisplay: getComputedStyle(document.querySelector('[role="region"][aria-label="Stories"]')).display,
    leftRailDisplay: getComputedStyle(document.querySelector('[role="navigation"][aria-label="Shortcuts"]')).display,
    theme: document.documentElement.getAttribute('data-cm-theme'),
  };
</script>`;

/** A page shaped like facebook.com, built only from sanitized fixtures. */
export function feedPage(units: string[] = FEED_UNITS): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Facebook</title>
<style>body{margin:0;font:15px system-ui;background:var(--web-wash);color:var(--primary-text)} .row{display:flex;justify-content:space-between} [role=main]{flex:1 1 744px;display:flex;flex-direction:column;align-items:center} [role=navigation][aria-label=Shortcuts],[role=complementary]{flex:0 9999 360px}</style>
</head><body>
${fixture('top-bar')}
<div class="row">
  ${fixture('left-rail')}
  <div role="main">
    ${fixture('stories')}
    ${PARSE_PROBE}
    ${fixture('composer')}
    <div class="feed-list">${units.map((u) => `<div class="unit" data-name="${u}">${fixture(u)}</div>`).join('')}</div>
  </div>
  ${fixture('right-rail')}
</div>
</body></html>`;
}

/** The feed as a reader whose Facebook is not in English gets it. */
export function otherLanguagePage(): string {
  const [head, body] = feedPage().split('<body>') as [string, string];
  // The probe looks for English labels, and is not part of Facebook's page.
  return `${head}<body>${inAnotherLanguage(body.replace(PARSE_PROBE, ''))}`;
}

export function blockedSectionPage(): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Reels</title></head><body>
${fixture('top-bar')}
<div role="main"><video id="reel" muted loop src="data:video/mp4;base64,"></video></div>
</body></html>`;
}

export function messagesPage(): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Messenger | Facebook</title></head><body>${fixture('top-bar')}<div role="main"><h1>Messages</h1></div></body></html>`;
}

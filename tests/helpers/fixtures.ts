import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// String paths only: under jsdom, the global URL is not Node's.
export const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '../fixtures/');

export const fixtureNames = () => readdirSync(FIXTURES_DIR).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));

export function fixture(name: string): string {
  return readFileSync(`${FIXTURES_DIR}${name}.html`, 'utf8');
}

/** Parses a fixture into a detached element (its first element). */
export function fixtureElement(name: string, doc: Document = document): Element {
  const template = doc.createElement('template');
  template.innerHTML = fixture(name);
  const el = template.content.firstElementChild;
  if (!el) throw new Error(`fixture ${name} is empty`);
  return el;
}

/**
 * Builds a page shaped like Facebook's: the top bar, then a row with the left
 * rail, the main column (composer, Stories, feed list) and the right rail.
 */
export function mountPage(feedUnits: string[] = [], doc: Document = document): void {
  doc.body.innerHTML = `
    ${fixture('top-bar')}
    <div class="row">
      ${fixture('left-rail')}
      <div role="main">
        ${fixture('stories')}
        ${fixture('composer')}
        <div class="feed-list">${feedUnits.map((u) => fixture(u)).join('')}</div>
      </div>
      ${fixture('right-rail')}
    </div>`;
}

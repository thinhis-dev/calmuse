/**
 * Turns a raw Facebook DOM snapshot into a fixture with no personal data.
 * The rules are in src/shared/sanitize.ts.
 *
 * Usage: node scripts/sanitize-fixture.ts < raw.html > tests/fixtures/name.html
 * The input may be plain HTML, a JSON-encoded string (as agent-browser eval prints it)
 * or a problem report saved by the extension (its picked element is used).
 */
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { sanitizeChildren } from '../src/shared/sanitize.ts';

function readHtml(input: string): string {
  const start = input.trimStart()[0];
  if (start === '"') return JSON.parse(input) as string;
  if (start !== '{') return input;
  const html = (JSON.parse(input) as { html?: { picked?: string } }).html?.picked;
  if (!html) throw new Error('This report has no picked element.');
  return html;
}

export function sanitizeFixture(input: string): string {
  const dom = new JSDOM(`<!doctype html><body>${readHtml(input)}</body>`);
  return `${sanitizeChildren(dom.window.document.body)}\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.stdout.write(sanitizeFixture(readFileSync(0, 'utf8')));
}

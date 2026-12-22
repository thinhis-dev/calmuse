import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateHideCss } from '../src/content/hide-css.ts';

const STYLES_DIR = join(dirname(fileURLToPath(import.meta.url)), '../src/content/styles/');

/** Static stylesheets appended after the generated hide rules, in cascade order. */
export const STATIC_STYLES = ['fonts.css', 'layout.css', 'theme.css', 'reading.css', 'interstitial.css'] as const;

/**
 * The one stylesheet the manifest injects at document_start: hide rules generated
 * from the selector registry, then the static styles.
 */
export function buildContentCss(): string {
  const parts = [generateHideCss(), ...STATIC_STYLES.map((f) => readFileSync(STYLES_DIR + f, 'utf8'))];
  return parts.join('\n');
}

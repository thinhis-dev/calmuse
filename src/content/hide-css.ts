import { HIDE_RULES } from '../shared/settings.ts';
import { ATTR_DEBUG, ATTR_HIDDEN, ATTR_READING, showAttribute } from './apply-settings.ts';
import { LAYOUT_HIDE_SELECTORS, READING_HIDE_SELECTORS, STATIC_HIDE_SELECTORS, TAB_BAR } from './selectors.ts';

const HIDE = '{ display: none !important; }';

/**
 * Builds the hide rules from the selector registry, so every selector is written
 * once. Each rule is on unless <html> carries its opt-out attribute.
 */
export function generateHideCss(): string {
  const blocks: string[] = ['/* Generated from src/content/selectors.ts: do not edit by hand. */'];
  for (const rule of HIDE_RULES) {
    const selectors = STATIC_HIDE_SELECTORS[rule];
    if (!selectors?.length) continue;
    const guard = `html:not([${showAttribute(rule)}])`;
    blocks.push(`/* ${rule} */\n${selectors.map((s) => `${guard} ${s}`).join(',\n')} ${HIDE}`);
  }
  blocks.push(
    `/* Units hidden by the feed filter */\nhtml:not([${ATTR_DEBUG}]) [${ATTR_HIDDEN}] ${HIDE}`,
    `html[${ATTR_DEBUG}] [${ATTR_HIDDEN}] { outline: 3px dashed #d9480f !important; outline-offset: -3px; opacity: 0.55; }`,
    `/* Reading layout: Facebook chrome and engagement noise */\n${[...LAYOUT_HIDE_SELECTORS, ...READING_HIDE_SELECTORS].map((s) => `html[${ATTR_READING}] ${s}`).join(',\n')} ${HIDE}`,
    `html[${ATTR_READING}]:not([${showAttribute('navTabs')}]) ${TAB_BAR} ${HIDE}`,
  );
  return `${blocks.join('\n\n')}\n`;
}

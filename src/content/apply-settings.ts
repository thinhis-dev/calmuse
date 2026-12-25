import { HIDE_RULES, mergeSettings, type HideRule, type ReadingFont, type ReadingSettings, type Settings, type Theme } from '../shared/settings.ts';

/**
 * Settings reach the page as attributes on <html>, which the injected stylesheet reads.
 * Hide rules are on by default in CSS; an attribute only turns one off, so the page
 * is already clean before any setting has loaded.
 */
export const ATTR_THEME = 'data-cm-theme';
/** Set to the palette's name, except for the default one. */
export const ATTR_COLOR = 'data-cm-color';
export const ATTR_READING = 'data-cm-reading';
export const ATTR_DEBUG = 'data-cm-debug';
/** Set on a feed unit (or other element) that a JavaScript detector hid; the value is the rule. */
export const ATTR_HIDDEN = 'data-cm-hidden';

/** The page-side cache that lets document_start read settings synchronously. */
export const CACHE_KEY = 'calmuse:settings';

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** `leftRail` → `data-cm-show-left-rail`: present means "do not hide". */
export function showAttribute(rule: HideRule): string {
  return `data-cm-show-${kebab(rule)}`;
}

export type ResolvedTheme = 'light' | 'dark';

export function resolveTheme(theme: Theme, prefersDark: boolean): ResolvedTheme {
  if (theme === 'auto') return prefersDark ? 'dark' : 'light';
  return theme;
}

function toggle(root: Element, name: string, on: boolean, value = ''): void {
  if (on) root.setAttribute(name, value);
  else root.removeAttribute(name);
}

/** CSS font families; the bundled ones are declared in styles/fonts.css. */
const FONT_FAMILIES: Readonly<Record<Exclude<ReadingFont, 'custom'>, string>> = {
  literata: '"Calmuse Literata", Georgia, serif',
  'source-serif': '"Calmuse Source Serif 4", Georgia, serif',
  lora: '"Calmuse Lora", Georgia, serif',
  merriweather: '"Calmuse Merriweather", Georgia, serif',
  'be-vietnam': '"Calmuse Be Vietnam Pro", system-ui, sans-serif',
  // Facebook picks this per system (Segoe UI on Windows); the list is only a fallback.
  facebook: 'var(--font-family-default, "Segoe UI Historic", "Segoe UI", Helvetica, Arial, sans-serif)',
};

export function fontFamily({ font, customFont }: ReadingSettings): string {
  if (font !== 'custom') return FONT_FAMILIES[font];
  // customFont is cleaned by mergeSettings, so it cannot contain a quote.
  return customFont ? `"${customFont}", ${FONT_FAMILIES.literata}` : FONT_FAMILIES.literata;
}

/** Sets the variables that styles/reading.css reads. The Aa panel also calls this to preview a change. */
export function applyReading(reading: ReadingSettings, root: HTMLElement = document.documentElement): void {
  root.style.setProperty('--cm-font', fontFamily(reading));
  root.style.setProperty('--cm-size', `${reading.size}px`);
  root.style.setProperty('--cm-line-height', String(reading.lineHeight));
  root.style.setProperty('--cm-line-width', String(reading.width));
}

export interface PageState {
  prefersDark: boolean;
  /** The page is a Home feed, the only place the reading layout applies. */
  onFeed: boolean;
}

export function applySettings(settings: Settings, page: PageState, root: HTMLElement = document.documentElement): void {
  for (const rule of HIDE_RULES) toggle(root, showAttribute(rule), !settings.hide[rule]);
  root.setAttribute(ATTR_THEME, resolveTheme(settings.theme, page.prefersDark));
  toggle(root, ATTR_COLOR, settings.color !== 'brown', settings.color);
  toggle(root, ATTR_READING, settings.readingLayout && page.onFeed);
  applyReading(settings.reading, root);
  toggle(root, ATTR_DEBUG, settings.debug);
}

export function readCachedSettings(storage: Storage = localStorage): Settings | null {
  try {
    const raw = storage.getItem(CACHE_KEY);
    return raw ? mergeSettings(JSON.parse(raw)) : null;
  } catch {
    // Storage can be blocked or the value corrupted: fall back to the CSS defaults.
    return null;
  }
}

export function writeCachedSettings(settings: Settings, storage: Storage = localStorage): void {
  try {
    storage.setItem(CACHE_KEY, JSON.stringify(settings));
  } catch {
    // A full or blocked storage only costs the no-flash cache, not correctness.
  }
}

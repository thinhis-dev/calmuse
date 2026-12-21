import { HIDE_RULES, mergeSettings, type HideRule, type Settings, type Theme } from '../shared/settings.ts';

/**
 * Settings reach the page as attributes on <html>, which the injected stylesheet reads.
 * Hide rules are on by default in CSS; an attribute only turns one off, so the page
 * is already clean before any setting has loaded.
 */
export const ATTR_THEME = 'data-cm-theme';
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

export function applySettings(settings: Settings, prefersDark: boolean, root: Element = document.documentElement): void {
  for (const rule of HIDE_RULES) toggle(root, showAttribute(rule), !settings.hide[rule]);
  root.setAttribute(ATTR_THEME, resolveTheme(settings.theme, prefersDark));
  toggle(root, ATTR_READING, settings.readingMode);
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

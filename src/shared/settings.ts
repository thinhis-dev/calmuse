export type Theme = 'auto' | 'light' | 'dark';
/** The palette. Each one has a light and a dark version, and the theme picks between them. */
export type Color = 'brown' | 'grey' | 'blue';
export const COLORS: readonly Color[] = ['brown', 'grey', 'blue'];
export type FeedFilter = 'friends' | 'all' | 'favorites' | 'groups' | 'pages';

export const FEED_FILTERS: readonly FeedFilter[] = ['friends', 'all', 'favorites', 'groups', 'pages'];

/** What Home opens: one feed tab, the last tab used, or Facebook's own Home. */
export type HomeFeed = FeedFilter | 'last' | 'facebook';
export const HOME_FEEDS: readonly HomeFeed[] = [...FEED_FILTERS, 'last', 'facebook'];

export type ReadingFont = 'literata' | 'source-serif' | 'lora' | 'merriweather' | 'be-vietnam' | 'facebook' | 'custom';
export const READING_FONTS: readonly ReadingFont[] = ['literata', 'source-serif', 'lora', 'merriweather', 'be-vietnam', 'facebook', 'custom'];

export interface ReadingSettings {
  font: ReadingFont;
  /** The name of a font installed on the computer, used when `font` is "custom". */
  customFont: string;
  /** Text size in px. */
  size: number;
  lineHeight: number;
  /** Line width as a multiple of the text size, so it grows with it. */
  width: number;
}

/** Allowed range and step of each reading number; the Aa panel draws its sliders from this. */
export const READING_RANGES = {
  size: { min: 16, max: 30, step: 1 },
  lineHeight: { min: 1.3, max: 2.1, step: 0.05 },
  width: { min: 24, max: 44, step: 1 },
} as const;

export interface HideSettings {
  leftRail: boolean;
  navTabs: boolean;
  appMenu: boolean;
  notifications: boolean;
  accountMenu: boolean;
  logo: boolean;
  composer: boolean;
  stories: boolean;
  newMessageButton: boolean;
  shareButton: boolean;
  sponsored: boolean;
  reelsShelf: boolean;
  peopleYouMayKnow: boolean;
}

export type HideRule = keyof HideSettings;

export interface Settings {
  theme: Theme;
  color: Color;
  /** The book-like page on Home feeds. */
  readingLayout: boolean;
  reading: ReadingSettings;
  homeFeed: HomeFeed;
  /** The last feed tab the user chose. */
  feedFilter: FeedFilter;
  /** Cover Reels, Marketplace, Gaming and Watch with an interstitial. */
  blockPages: boolean;
  messengerFullPage: boolean;
  hide: HideSettings;
  /** Outline and log filter decisions instead of hiding. */
  debug: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  theme: 'auto',
  color: 'brown',
  readingLayout: true,
  reading: Object.freeze({ font: 'literata', customFont: '', size: 20, lineHeight: 1.65, width: 34 }),
  homeFeed: 'all',
  feedFilter: 'all',
  blockPages: true,
  messengerFullPage: true,
  hide: Object.freeze({
    leftRail: true,
    navTabs: true,
    appMenu: true,
    notifications: true,
    accountMenu: true,
    logo: true,
    composer: true,
    stories: true,
    newMessageButton: true,
    shareButton: true,
    sponsored: true,
    reelsShelf: true,
    peopleYouMayKnow: true,
  }),
  debug: false,
});

export const HIDE_RULES = Object.keys(DEFAULT_SETTINGS.hide) as HideRule[];

/** The key under which the whole settings object lives in chrome.storage.sync. */
export const STORAGE_KEY = 'settings';

export type SettingsPatch = Partial<Omit<Settings, 'hide' | 'reading'>> & { hide?: Partial<HideSettings>; reading?: Partial<ReadingSettings> };

const THEMES: readonly Theme[] = ['auto', 'light', 'dark'];

function pick<T>(value: unknown, fallback: T, valid: (v: unknown) => boolean): T {
  return valid(value) ? (value as T) : fallback;
}

const isBool = (v: unknown) => typeof v === 'boolean';
const asObject = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;

function clamp(value: unknown, fallback: number, { min, max }: { min: number; max: number }): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/** Font names are letters, digits, spaces and a few marks; anything else could break out of the CSS value. */
export function cleanFontName(value: unknown): string {
  return typeof value === 'string' ? value.replace(/[^\p{L}\p{M}\p{N} ._+&-]/gu, '').trim().slice(0, 60) : '';
}

function mergeReading(stored: unknown, base: ReadingSettings): ReadingSettings {
  const r = asObject(stored);
  return {
    font: pick(r.font, base.font, (v) => READING_FONTS.includes(v as ReadingFont)),
    customFont: r.customFont === undefined ? base.customFont : cleanFontName(r.customFont),
    size: clamp(r.size, base.size, READING_RANGES.size),
    lineHeight: clamp(r.lineHeight, base.lineHeight, READING_RANGES.lineHeight),
    width: clamp(r.width, base.width, READING_RANGES.width),
  };
}

/** Version 1.0 stored an on/off `friendsFeed` switch: off meant Facebook's own Home. */
function mergeHomeFeed(s: Record<string, unknown>, base: HomeFeed): HomeFeed {
  if (s.homeFeed === undefined && s.friendsFeed === false) return 'facebook';
  return pick(s.homeFeed, base, (v) => HOME_FEEDS.includes(v as HomeFeed));
}

/**
 * Merges stored values over the defaults. Unknown keys are dropped and values of
 * the wrong type fall back to their default, so a key added in a later version,
 * or a corrupted value, never breaks the extension.
 */
export function mergeSettings(stored: unknown, base: Readonly<Settings> = DEFAULT_SETTINGS): Settings {
  const s = asObject(stored);
  const storedHide = asObject(s.hide);
  const hide = {} as HideSettings;
  for (const rule of HIDE_RULES) hide[rule] = pick(storedHide[rule], base.hide[rule], isBool);
  return {
    theme: pick(s.theme, base.theme, (v) => THEMES.includes(v as Theme)),
    color: pick(s.color, base.color, (v) => COLORS.includes(v as Color)),
    readingLayout: pick(s.readingLayout, base.readingLayout, isBool),
    reading: mergeReading(s.reading, base.reading),
    homeFeed: mergeHomeFeed(s, base.homeFeed),
    feedFilter: pick(s.feedFilter, base.feedFilter, (v) => FEED_FILTERS.includes(v as FeedFilter)),
    blockPages: pick(s.blockPages, base.blockPages, isBool),
    messengerFullPage: pick(s.messengerFullPage, base.messengerFullPage, isBool),
    hide,
    debug: pick(s.debug, base.debug, isBool),
  };
}

export function applyPatch(current: Settings, patch: SettingsPatch): Settings {
  return mergeSettings({ ...current, ...patch, hide: { ...current.hide, ...patch.hide }, reading: { ...current.reading, ...patch.reading } });
}

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  return mergeSettings(stored[STORAGE_KEY]);
}

let lastSave: Promise<unknown> = Promise.resolve();

/**
 * Saves a partial change on top of the latest stored settings and returns the result.
 * Saves run one after another: each one reads, changes and writes the whole object,
 * so two at once would lose the first change.
 */
export function saveSettings(patch: SettingsPatch): Promise<Settings> {
  const save = async () => {
    const next = applyPatch(await loadSettings(), patch);
    await chrome.storage.sync.set({ [STORAGE_KEY]: next });
    return next;
  };
  // A failed save is reported to its own caller and must not block the next one.
  const result = lastSave.then(save, save);
  lastSave = result;
  return result;
}

/** Calls back with the full merged settings whenever they change in sync storage. Returns an unsubscribe function. */
export function onSettingsChanged(callback: (settings: Settings) => void): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== 'sync' || !(STORAGE_KEY in changes)) return;
    callback(mergeSettings(changes[STORAGE_KEY]?.newValue));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

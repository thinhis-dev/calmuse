export type Theme = 'auto' | 'light' | 'dark';
export type FeedFilter = 'friends' | 'all' | 'favorites' | 'groups' | 'pages';

export const FEED_FILTERS: readonly FeedFilter[] = ['friends', 'all', 'favorites', 'groups', 'pages'];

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
  readingMode: boolean;
  /** Home opens a chronological feed tab. */
  friendsFeed: boolean;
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
  readingMode: false,
  friendsFeed: true,
  feedFilter: 'friends',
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

export type SettingsPatch = Partial<Omit<Settings, 'hide'>> & { hide?: Partial<HideSettings> };

const THEMES: readonly Theme[] = ['auto', 'light', 'dark'];

function pick<T>(value: unknown, fallback: T, valid: (v: unknown) => boolean): T {
  return valid(value) ? (value as T) : fallback;
}

const isBool = (v: unknown) => typeof v === 'boolean';

/**
 * Merges stored values over the defaults. Unknown keys are dropped and values of
 * the wrong type fall back to their default, so a key added in a later version,
 * or a corrupted value, never breaks the extension.
 */
export function mergeSettings(stored: unknown, base: Readonly<Settings> = DEFAULT_SETTINGS): Settings {
  const s = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const storedHide = (s.hide && typeof s.hide === 'object' ? s.hide : {}) as Record<string, unknown>;
  const hide = {} as HideSettings;
  for (const rule of HIDE_RULES) hide[rule] = pick(storedHide[rule], base.hide[rule], isBool);
  return {
    theme: pick(s.theme, base.theme, (v) => THEMES.includes(v as Theme)),
    readingMode: pick(s.readingMode, base.readingMode, isBool),
    friendsFeed: pick(s.friendsFeed, base.friendsFeed, isBool),
    feedFilter: pick(s.feedFilter, base.feedFilter, (v) => FEED_FILTERS.includes(v as FeedFilter)),
    blockPages: pick(s.blockPages, base.blockPages, isBool),
    messengerFullPage: pick(s.messengerFullPage, base.messengerFullPage, isBool),
    hide,
    debug: pick(s.debug, base.debug, isBool),
  };
}

export function applyPatch(current: Settings, patch: SettingsPatch): Settings {
  return mergeSettings({ ...current, ...patch, hide: { ...current.hide, ...patch.hide } });
}

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  return mergeSettings(stored[STORAGE_KEY]);
}

/** Saves a partial change on top of the latest stored settings and returns the result. */
export async function saveSettings(patch: SettingsPatch): Promise<Settings> {
  const next = applyPatch(await loadSettings(), patch);
  await chrome.storage.sync.set({ [STORAGE_KEY]: next });
  return next;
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

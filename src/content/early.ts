/**
 * Content script entry, run at document_start on every facebook.com page.
 *
 * Order matters for "no flash": the manifest has already injected the stylesheet
 * (hide rules on by default). This script first applies the cached settings
 * synchronously, then handles the route, then reconciles with chrome.storage.
 */
import { isCalmuseMessage } from '../shared/messages.ts';
import { DEFAULT_SETTINGS, loadSettings, onSettingsChanged, saveSettings, type Settings } from '../shared/settings.ts';
import { homeFeedPath, isHomePath, MESSAGES_PATH } from '../shared/urls.ts';
import { logOut } from './account-actions.ts';
import { applyReading, applySettings, readCachedSettings, writeCachedSettings } from './apply-settings.ts';
import { watchDom } from './dom-watch.ts';
import { FeedFilter } from './feed-filter.ts';
import { FeedPage } from './feed-page.ts';
import { HomeFeedRedirect } from './home-feed.ts';
import { Interstitial } from './interstitial.ts';
import { log, remember } from './log.ts';
import { interceptMessenger } from './messenger.ts';
import { watchPostKeys } from './post-keys.ts';
import { Reporter } from './reporter.ts';
import { returnToReading } from './return-to-reading.ts';
import { watchRoute } from './router.ts';
import { FEED_STORY } from './selectors.ts';
import { Shell } from './shell.ts';

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let settings: Settings = readCachedSettings() ?? { ...DEFAULT_SETTINGS };

const feedPage = new FeedPage();
let onFeed = feedPage.isShown(location.pathname);

const apply = () => applySettings(settings, { prefersDark: darkQuery.matches, onFeed });
apply();

if (import.meta.env.DEV) log.info('content script running', location.pathname);

const homeFeed = new HomeFeedRedirect({
  getSettings: () => settings,
  rememberFilter: (feedFilter) => {
    settings = { ...settings, feedFilter };
    writeCachedSettings(settings);
    saveSettings({ feedFilter }).catch((e: unknown) => log.warn('could not save the feed tab', e));
  },
  hasFeed: () => document.querySelector(FEED_STORY) !== null,
  navigate: (path) => location.replace(path),
  session: sessionStorage,
});

const interstitial = new Interstitial(() => {
  if (!returnToReading(window.navigation)) location.assign(homeFeedPath(settings) ?? '/');
});
const feedFilter = new FeedFilter(settings);
const shell = new Shell({
  save: (patch) => void saveSettings(patch).catch((e: unknown) => log.warn('could not save the reading settings', e)),
  preview: applyReading,
  refresh: () => {
    // Chrome would restore the old position; a refresh should start at the newest post.
    window.scrollTo(0, 0);
    location.reload();
  },
});
const reporter = new Reporter({ getSettings: () => settings, version: () => chrome.runtime.getManifest().version, restorePage: apply });
const syncShell = () => shell.update(settings, new URL(location.href), settings.readingLayout && onFeed);
syncShell();

/** Turns the reading layout on or off as Home feeds come and go. Cheap: runs on every DOM batch. */
function syncFeedPage(): void {
  const next = feedPage.isShown(location.pathname);
  if (next === onFeed) return;
  onFeed = next;
  apply();
  syncShell();
}

/**
 * The visual layers trust the synchronous cache, but the Home redirect navigates
 * away and cannot be undone, so it waits for the stored settings (a few ms): the
 * cache can be missing or stale when settings changed while no Facebook tab was open.
 */
let storedSettingsLoaded = false;

function onRoute(url: URL): void {
  if (storedSettingsLoaded && homeFeed.onRoute(url)) return;
  syncFeedPage();
  syncShell();
  interstitial.update(url, settings);
}

/** Applies a settings change to everything already running, with no reload. */
function onSettings(next: Settings): void {
  settings = next;
  writeCachedSettings(settings);
  apply();
  feedFilter.update(settings);
  syncShell();
  homeFeed.syncHomeTab();
  interstitial.update(new URL(location.href), settings);
}

onRoute(new URL(location.href));
watchRoute(onRoute);
interceptMessenger(
  () => settings.messengerFullPage,
  () => location.assign(MESSAGES_PATH),
);
darkQuery.addEventListener('change', apply);
watchPostKeys(() => settings.readingLayout && isHomePath(location.pathname));

watchDom(() => {
  syncFeedPage();
  feedFilter.scan();
  homeFeed.syncHomeTab();
});

// Calmuse's own crashes, for a problem report. Errors in Facebook's scripts are not ours to keep.
window.addEventListener('error', (event) => {
  if (event.filename.startsWith('chrome-extension://')) remember('crash:', event.message);
});

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isCalmuseMessage(message)) return false;
  if (message.type === 'report') {
    reporter.open();
    sendResponse({ ok: true });
    return false;
  }
  logOut().then(sendResponse, (e: unknown) => sendResponse({ ok: false, reason: String(e) }));
  return true; // The response is sent asynchronously.
});

onSettingsChanged(onSettings);
loadSettings().then(
  (stored) => {
    storedSettingsLoaded = true;
    onSettings(stored);
    onRoute(new URL(location.href));
  },
  (e: unknown) => log.warn('could not load settings', e),
);

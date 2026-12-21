/**
 * Content script entry, run at document_start on every facebook.com page.
 *
 * Order matters for "no flash": the manifest has already injected the stylesheet
 * (hide rules on by default). This script first applies the cached settings
 * synchronously, then handles the route, then reconciles with chrome.storage.
 */
import { isCalmuseMessage } from '../shared/messages.ts';
import { DEFAULT_SETTINGS, loadSettings, onSettingsChanged, saveSettings, type Settings } from '../shared/settings.ts';
import { feedPath, MESSAGES_PATH } from '../shared/urls.ts';
import { logOut } from './account-actions.ts';
import { applySettings, readCachedSettings, writeCachedSettings } from './apply-settings.ts';
import { watchDom } from './dom-watch.ts';
import { FeedFilter } from './feed-filter.ts';
import { FriendsFeed } from './friends-feed.ts';
import { Interstitial } from './interstitial.ts';
import { log } from './log.ts';
import { interceptMessenger } from './messenger.ts';
import { watchRoute } from './router.ts';
import { FEED_STORY } from './selectors.ts';

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let settings: Settings = readCachedSettings() ?? { ...DEFAULT_SETTINGS };

const apply = () => applySettings(settings, darkQuery.matches);
apply();

if (import.meta.env.DEV) log.info('content script running', location.pathname);

const friendsFeed = new FriendsFeed({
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

const interstitial = new Interstitial(() => location.assign(feedPath(settings.feedFilter)));
const feedFilter = new FeedFilter(settings);

/**
 * The visual layers trust the synchronous cache, but the Home redirect navigates
 * away and cannot be undone, so it waits for the stored settings (a few ms): the
 * cache can be missing or stale when settings changed while no Facebook tab was open.
 */
let storedSettingsLoaded = false;

function onRoute(url: URL): void {
  if (storedSettingsLoaded && friendsFeed.onRoute(url)) return;
  interstitial.update(url.pathname, settings);
}

/** Applies a settings change to everything already running, with no reload. */
function onSettings(next: Settings): void {
  settings = next;
  writeCachedSettings(settings);
  apply();
  feedFilter.update(settings);
  friendsFeed.syncHomeTab();
  interstitial.update(location.pathname, settings);
}

onRoute(new URL(location.href));
watchRoute(onRoute);
interceptMessenger(
  () => settings.messengerFullPage,
  () => location.assign(MESSAGES_PATH),
);
darkQuery.addEventListener('change', apply);

watchDom(() => {
  feedFilter.scan();
  friendsFeed.syncHomeTab();
});

chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  if (!isCalmuseMessage(message)) return false;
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

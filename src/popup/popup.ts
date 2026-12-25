import type { LogoutResult } from '../shared/messages.ts';
import {
  HIDE_RULES,
  loadSettings,
  onSettingsChanged,
  saveSettings,
  type Color,
  type HideRule,
  type HomeFeed,
  type Settings,
  type SettingsPatch,
  type Theme,
} from '../shared/settings.ts';
import { FACEBOOK_ORIGIN, isFacebookUrl, SETTINGS_PATH } from '../shared/urls.ts';

/** Plain labels for the Hide switches, in display order. */
export const HIDE_LABELS: Readonly<Record<HideRule, string>> = {
  leftRail: 'Left sidebar',
  navTabs: 'Reels, Marketplace, Groups and Gaming tabs',
  appMenu: 'App menu',
  notifications: 'Notifications bell',
  accountMenu: 'Account menu',
  logo: 'Facebook logo',
  composer: '"What\'s on your mind" box',
  stories: 'Stories',
  newMessageButton: 'New message button',
  shareButton: 'Share buttons',
  sponsored: 'Sponsored posts and ads',
  reelsShelf: 'Reels in the feed',
  peopleYouMayKnow: 'People you may know',
};

type BoolKey = 'readingLayout' | 'blockPages' | 'messengerFullPage' | 'debug';

export function renderHideRules(container: HTMLElement): void {
  const doc = container.ownerDocument;
  container.replaceChildren(
    ...HIDE_RULES.map((rule) => {
      const label = doc.createElement('label');
      label.className = 'switch';
      const text = doc.createElement('span');
      text.textContent = HIDE_LABELS[rule];
      const input = doc.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('role', 'switch');
      input.dataset.hide = rule;
      label.append(text, input);
      return label;
    }),
  );
}

/** Puts the settings into the form. */
export function writeForm(root: ParentNode, settings: Settings): void {
  root.querySelector<HTMLSelectElement>('select[data-select="homeFeed"]')!.value = settings.homeFeed;
  for (const radio of root.querySelectorAll<HTMLInputElement>('input[name="theme"]')) radio.checked = radio.value === settings.theme;
  for (const radio of root.querySelectorAll<HTMLInputElement>('input[name="color"]')) radio.checked = radio.value === settings.color;
  for (const input of root.querySelectorAll<HTMLInputElement>('input[data-key]')) input.checked = settings[input.dataset.key as BoolKey];
  for (const input of root.querySelectorAll<HTMLInputElement>('input[data-hide]')) input.checked = settings.hide[input.dataset.hide as HideRule];
}

/** The settings change one form control stands for, or null for anything else. */
export function patchFor(input: HTMLInputElement | HTMLSelectElement): SettingsPatch | null {
  if (input instanceof HTMLSelectElement) return input.dataset.select === 'homeFeed' ? { homeFeed: input.value as HomeFeed } : null;
  if (input.name === 'theme') return input.checked ? { theme: input.value as Theme } : null;
  if (input.name === 'color') return input.checked ? { color: input.value as Color } : null;
  if (input.dataset.key) return { [input.dataset.key as BoolKey]: input.checked };
  if (input.dataset.hide) return { hide: { [input.dataset.hide as HideRule]: input.checked } };
  return null;
}

async function activeTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

/** The Facebook origin of the active tab (web. or www.), or the default one. */
function facebookOrigin(tab: chrome.tabs.Tab | undefined): string {
  return tab?.url && isFacebookUrl(tab.url) ? new URL(tab.url).origin : FACEBOOK_ORIGIN;
}

async function openSettings(): Promise<void> {
  const tab = await activeTab();
  const url = facebookOrigin(tab) + SETTINGS_PATH;
  if (tab?.id !== undefined && isFacebookUrl(tab.url)) await chrome.tabs.update(tab.id, { url });
  else await chrome.tabs.create({ url });
  window.close();
}

function waitForLoad(tabId: number, timeoutMs = 20_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error('Facebook took too long to load.'));
    }, timeoutMs);
    const listener = (id: number, info: { status?: string }) => {
      if (id !== tabId || info.status !== 'complete') return;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    };
    chrome.tabs.onUpdated.addListener(listener);
  });
}

async function sendLogout(tabId: number, attempts = 5): Promise<LogoutResult> {
  for (let i = 1; ; i++) {
    try {
      return (await chrome.tabs.sendMessage(tabId, { type: 'logout' })) as LogoutResult;
    } catch (error) {
      // The content script may still be starting in a tab that just loaded.
      if (i >= attempts) throw error;
      await new Promise((r) => setTimeout(r, 400));
    }
  }
}

async function logOut(status: HTMLElement): Promise<void> {
  status.textContent = 'Logging out…';
  try {
    const tab = await activeTab();
    let tabId: number;
    if (tab?.id !== undefined && isFacebookUrl(tab.url)) {
      tabId = tab.id;
    } else {
      // Opened in the background, so this popup stays open to finish the job.
      const created = await chrome.tabs.create({ url: `${FACEBOOK_ORIGIN}/`, active: false });
      if (created.id === undefined) throw new Error('Could not open Facebook.');
      tabId = created.id;
      await waitForLoad(tabId);
    }
    const result = await sendLogout(tabId);
    if (!result.ok) {
      status.textContent = result.reason;
      await chrome.tabs.update(tabId, { active: true });
      return;
    }
    status.textContent = 'Logged out.';
    await chrome.tabs.update(tabId, { active: true });
  } catch {
    status.textContent = 'Could not reach Facebook. Reload the Facebook tab and try again.';
  }
}

/** Opens the report panel on the Facebook page, where the problem can be clicked. */
async function reportProblem(status: HTMLElement): Promise<void> {
  const tab = await activeTab();
  if (tab?.id === undefined || !isFacebookUrl(tab.url)) {
    status.textContent = 'Open the Facebook page with the problem, then click this again.';
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'report' });
    window.close();
  } catch {
    status.textContent = 'Could not reach the page. Reload the Facebook tab and try again.';
  }
}

export async function initPopup(doc: Document = document): Promise<void> {
  renderHideRules(doc.getElementById('hide-rules')!);
  const version = doc.getElementById('version');
  if (version) version.textContent = `v${chrome.runtime.getManifest().version}`;

  const show = (settings: Settings) => {
    writeForm(doc, settings);
    doc.documentElement.dataset.color = settings.color;
  };
  show(await loadSettings());
  onSettingsChanged(show);

  doc.addEventListener('change', (event) => {
    if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) return;
    const patch = patchFor(event.target);
    if (patch) void saveSettings(patch);
  });

  const status = doc.getElementById('status')!;
  doc.getElementById('open-settings')?.addEventListener('click', () => void openSettings());
  doc.getElementById('log-out')?.addEventListener('click', () => void logOut(status));
  const reportStatus = doc.getElementById('report-status')!;
  doc.getElementById('report-problem')?.addEventListener('click', () => void reportProblem(reportStatus));

  // The page starts inert: a change made before this point would be overwritten and never saved.
  doc.querySelector('main')?.removeAttribute('inert');
}

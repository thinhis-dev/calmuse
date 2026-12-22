import { FACEBOOK_URL_PATTERN } from './shared/urls.ts';

/** File names inside the built extension. */
export const CONTENT_SCRIPT_FILE = 'content.js';
export const CONTENT_STYLE_FILE = 'content.css';
export const POPUP_FILE = 'popup/index.html';

const ICON_SIZES = [16, 32, 48, 128] as const;

export function buildManifest(version: string, description: string): chrome.runtime.ManifestV3 {
  const icons = Object.fromEntries(ICON_SIZES.map((s) => [String(s), `icons/icon-${s}.png`]));
  return {
    manifest_version: 3,
    name: 'Calmuse',
    short_name: 'Calmuse',
    version,
    description,
    icons,
    permissions: ['storage'],
    host_permissions: [FACEBOOK_URL_PATTERN],
    content_scripts: [
      {
        matches: [FACEBOOK_URL_PATTERN],
        js: [CONTENT_SCRIPT_FILE],
        // Injected by Chrome before any page DOM exists, so hidden elements never paint.
        css: [CONTENT_STYLE_FILE],
        run_at: 'document_start',
        all_frames: false,
      },
    ],
    // Facebook's pages load the bundled reading fonts through the injected stylesheet.
    web_accessible_resources: [{ resources: ['fonts/*.woff2'], matches: [FACEBOOK_URL_PATTERN] }],
    action: { default_popup: POPUP_FILE, default_title: 'Calmuse', default_icon: icons },
  };
}

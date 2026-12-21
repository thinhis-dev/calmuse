---
phase: 1
title: "Phase 1: Project scaffold"
status: done
priority: P1
effort: "0.5d"
dependencies: []
---

# Phase 1: Project scaffold

## Overview

Set up a Manifest V3 extension built with TypeScript + Vite that loads unpacked
in Chrome, with a typed settings module that every later phase uses.

## Requirements

- Vite build with `@crxjs/vite-plugin`, which handles MV3, hot reload and the
  manifest in TypeScript. Check the current major version and its MV3 support in
  its docs before installing.
- Permissions: `storage`. Host access: `https://*.facebook.com/*` only (`www` redirects to `web` in some regions).
- Content script on `https://*.facebook.com/*`, excluding `/messages/*` from feed logic only, `run_at: document_start`, `all_frames: false`.
- A settings schema with defaults, backed by `chrome.storage.sync`, with a mirror
  cache in the page's `localStorage` so the content script can read it synchronously.

## Files to create

- `/home/bim-dev/projects/calmuse/package.json`: scripts `dev`, `build`, `test`, `lint`, `typecheck`, `zip`.
- `/home/bim-dev/projects/calmuse/tsconfig.json`, `vite.config.ts`, `.gitignore`, `eslint.config.js`.
- `/home/bim-dev/projects/calmuse/src/manifest.ts`: the MV3 manifest. Name "Calmuse", no Meta branding.
- `/home/bim-dev/projects/calmuse/src/shared/settings.ts`: the `Settings` type, `DEFAULT_SETTINGS`, `loadSettings()`, `saveSettings()`, `onSettingsChanged()`.
- `/home/bim-dev/projects/calmuse/src/content/early.ts`: the content script entry (empty shell for now).
- `/home/bim-dev/projects/calmuse/src/popup/index.html`, `popup.ts`: shell.
- `/home/bim-dev/projects/calmuse/public/icons/`: placeholder icons for 16, 32, 48 and 128 px. Final art comes in phase 10.
- `/home/bim-dev/projects/calmuse/tests/settings.test.ts`.

## Settings schema (draft)

```ts
type Theme = 'auto' | 'light' | 'dark';
interface Settings {
  theme: Theme;               // default 'auto'
  readingMode: boolean;       // default false
  friendsFeed: boolean;       // default true: Home opens a chronological feed tab
  feedFilter: 'friends' | 'all' | 'favorites' | 'groups' | 'pages'; // default 'friends'; last tab the user chose
  blockPages: boolean;        // default true: Reels/Marketplace/Gaming/Watch interstitial
  messengerFullPage: boolean; // default true
  hide: {                     // every rule defaults to true
    leftRail: boolean; navTabs: boolean; appMenu: boolean; notifications: boolean;
    accountMenu: boolean; logo: boolean; composer: boolean; stories: boolean;
    newMessageButton: boolean; shareButton: boolean;
    sponsored: boolean; reelsShelf: boolean; peopleYouMayKnow: boolean;
  };
  debug: boolean;             // default false: log filter misses to the console
}
```

## Implementation steps

1. `git init`, add a `.gitignore` (node_modules, dist, *.zip, .env*).
2. `npm init`, then install `vite`, `typescript`, `@crxjs/vite-plugin`, `@types/chrome`, `vitest`, `jsdom`, `eslint`, `typescript-eslint`.
3. Write the manifest, the Vite config and the settings module. Merge stored values over the defaults, so a newly added key falls back to its default.
4. Unit-test the settings: defaults, a partial stored object, and the onChanged callback (with a fake `chrome.storage`).
5. Add a `zip` script that packages `dist/` into `calmuse-<version>.zip`.

## Todo

- [x] Initialize the repo, then install and configure the tooling
- [x] Write the MV3 manifest with minimal permissions
- [x] Write the settings module and its tests
- [x] Load the extension unpacked in Chrome without errors

## Success criteria

- `npm run build && npm test && npm run typecheck && npm run lint` all pass.
- `dist/` loads as an unpacked extension. The content script logs once on facebook.com in dev mode.
- The manifest asks only for `storage` plus host access to `*.facebook.com`.

## Risks

- CRXJS version churn. If its MV3 support is unstable, switch to plain Vite multi-entry plus a hand-written `manifest.json`; the rest of the plan stays the same.
  **Happened (2026-12-21):** CRXJS 3.0.0 failed on Vite 8 and loads content scripts asynchronously, which breaks the no-flash rule. The build is plain Vite (`scripts/build.ts`): the popup as an HTML entry, the content script as one IIFE file, `content.css` and `manifest.json` generated. `npm run dev` rebuilds on change; there is no hot reload.

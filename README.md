# Calmuse

A Chrome extension that turns Facebook into a calm, reading-first Friends feed.

- **Friends first.** Home opens Facebook's chronological Friends feed. Facebook's own
  feed tabs (All, Favourites, Friends, Groups, Pages) stay, and Calmuse remembers the
  last one you picked.
- **Less noise.** Hides the left sidebar, the Reels/Marketplace/Groups/Gaming tabs,
  the app menu, notifications, the account menu, the logo, the "What's on your mind"
  box, Stories, the new message button and Share buttons. Each can be turned back on.
- **No ads or suggestions in the feed.** Sponsored posts, right-column ads, Reels boxes
  and "People you may know" are hidden.
- **Blocked sections.** Reels, Marketplace, Gaming and Watch show a quiet screen with
  "Back to feed" and "Continue anyway".
- **Messenger as a page.** The Messenger button opens `/messages/` instead of the chat popup.
- **Themes.** Light, dark, or follow the system.
- **Reading mode.** One narrow centered column, larger text, no counts or comment previews.
- **Popup.** Every switch applies at once, without reloading. Also links to
  Facebook's settings and a Log out button (the account menu is hidden).

Calmuse works with Facebook's English interface. It collects nothing and sends
nothing: see the [privacy policy](docs/privacy-policy.md). It needs only the `storage`
permission and access to `*.facebook.com`.

Calmuse is not affiliated with Meta.

## Install

**[Get Calmuse from the Chrome Web Store](https://chromewebstore.google.com/detail/calmuse/elmgkffgjkeamalglpchfejffhplilnf)**

Or build it from source:

```sh
npm install
npm run build
```

Then open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and
pick the `dist` folder.

## Development

Needs Node 24 or newer (the build scripts are TypeScript run directly by Node).

| Command | What it does |
|---|---|
| `npm run dev` | Rebuilds `dist/` when `src/` or `public/` changes; reload the extension in Chrome after each build |
| `npm run build` | Production build into `dist/` |
| `npm test` | Unit tests (Vitest, jsdom) |
| `npx playwright test` | End-to-end tests: loads `dist/` into Chromium against fake Facebook pages made from fixtures. Run `npm run build` first; `npx playwright install chromium` once |
| `npm run lint` | ESLint, including a rule against Facebook's generated class names |
| `npm run typecheck` | TypeScript |
| `npm run zip` | Packs `dist/` into `calmuse-<version>.zip` for the Web Store |

Layout:

- `src/content/`: the content script. `early.ts` is the entry; it runs at
  `document_start` so nothing flashes. `selectors.ts` holds every Facebook selector.
- `src/popup/`: the settings popup.
- `src/shared/`: settings and URL helpers used by both.
- `scripts/`: build, zip, fixture capture and sanitizing, icon rendering.
- `tests/fixtures/`: sanitized Facebook markup captured from the live site.

Docs:

- [Selector recon](docs/selector-recon.md): what Facebook's markup looks like, with dates.
- [Maintenance runbook](docs/maintenance-runbook.md): what to do when something leaks through.
- [QA checklist](docs/qa-checklist.md): the live check before each release.
- [Store listing](store/listing.md): the Chrome Web Store text and graphics.

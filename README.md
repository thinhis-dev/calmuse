# Calmuse

A Chrome extension that turns Facebook's feed into a calm page you read like a book.

- **A page, not a feed.** Posts sit on one centered page with book type and thin
  dividers. Facebook's logo, top bar, cards, profile pictures and counts are gone.
- **Aa reading controls.** Choose the font, text size, line spacing, line width, theme
  and colour. Five book fonts are included, all with Vietnamese letters, or use any font
  installed on your computer, or keep Facebook's own.
- **Three colours, light and dark.** Brown is cream paper by day and dark brown at night.
  Grey is e-ink grey or charcoal, and Blue is pale blue or blue-black.
- **A small menu.** All, Friends, Favourites, Groups, Pages, Saved and Messenger, plus a
  refresh button. Press J or K to jump between posts.
- **You choose Home.** It opens the All feed, newest first. The popup can switch it to
  another feed, the last one you used, or Facebook's own Home.
- **No ads or suggestions in the feed.** Sponsored posts, right-column ads, Reels boxes
  and "People you may know" are hidden, along with Stories, the post box and Share buttons.
- **One video, not a hundred.** A video you open from the feed plays. Scroll to the next one
  and Calmuse asks first; "Back to feed" returns you to the post you were reading.
- **Blocked sections.** Reels, Marketplace, Gaming and Watch show a quiet screen with
  "Back to feed" and "Continue anyway".
- **Popup.** Every switch applies at once, without reloading. The reading page can be
  turned off there. It also links to Facebook's settings and has a Log out button (the
  account menu is hidden).
- **Report a problem.** If an ad leaks through or a post goes missing, click the button in the
  popup, then click the spot. Calmuse writes a report without names, text or photos, for you to
  read, copy or save. It never sends it.

The reading page applies to Home feeds. Other Facebook pages get the warm colors and a
reduced top bar.

Calmuse works with Facebook in any language; it is checked in English and Vietnamese. Its own
menu is in English, and its Log out button knows those two languages only (in others it shows
you Facebook's account menu instead). It collects nothing and sends nothing: see the [privacy policy](docs/privacy-policy.md). It needs only the `storage`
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
| `npm run unpack -- <folder>` | Copies that zip into a folder and extracts it to `<folder>/<version>`, to load in Chrome |

Layout:

- `src/content/`: the content script. `early.ts` is the entry; it runs at
  `document_start` so nothing flashes. `selectors.ts` holds every Facebook selector.
  `shell.ts` is the menu and Aa panel; `styles/reading.css` is the page.
  `report.ts` builds a problem report; `reporter.ts` is its panel.
- `src/popup/`: the settings popup.
- `public/fonts/`: the bundled fonts and their licenses (SIL Open Font License).
- `src/shared/`: settings and URL helpers used by both, and the rules that remove personal data.
- `scripts/`: build, zip, fixture capture and sanitizing, icon rendering.
- `tests/fixtures/`: sanitized Facebook markup captured from the live site.

Docs:

- [Selector recon](docs/selector-recon.md): what Facebook's markup looks like, with dates.
- [Maintenance runbook](docs/maintenance-runbook.md): what to do when something leaks through.
- [QA checklist](docs/qa-checklist.md): the live check before each release.
- [Store listing](store/listing.md): the Chrome Web Store text and graphics.

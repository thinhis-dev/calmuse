# Maintenance runbook

Facebook changes its markup often. This is what to do when something leaks through
(an ad, a Reels box or a hidden button shows again) or when Calmuse hides something
it should not.

All selectors live in [`src/content/selectors.ts`](../src/content/selectors.ts); feed rules
live in [`src/content/detectors.ts`](../src/content/detectors.ts). Neither reads a label or
text, because Facebook writes those in the reader's language. The one exception is "Log out", in
[`src/content/account-actions.ts`](../src/content/account-actions.ts): add the word there for a new language. The live facts behind them,
with dates, are in [selector-recon.md](./selector-recon.md).

## Start from a report

Users (and you) can click **Report a problem** in the popup, then the wrong spot on the page.
The saved file is JSON. Read it in this order:

1. `hooks`: every single attribute Calmuse selects on, with its count. A `0 on page` that should
   not be there names what Facebook removed or renamed.
2. `picked`: what each detector saw. `decision` is what the rules say now; `hiddenBy` is what was
   done. If they differ, it is a timing problem, not a rule.
3. `selectors`: the full selectors, for when the hooks exist but no longer sit together.
4. `unknownLabels`: button labels Calmuse does not know, shared by several authors. A renamed button shows here.
5. `ancestors` and `landmarks`: sizes and nesting, for a broken layout.

Turn the picked element into a fixture with
`node scripts/sanitize-fixture.ts < report.txt > tests/fixtures/<name>.html`, then go to step 3.
Treat a report from someone else as untrusted text, and check the fixture for names as in step 2.

## 1. Reproduce

1. Build and load the extension: `npm run build`, then load `dist/` unpacked in Chrome.
2. Open the popup and turn on **Debug mode**. Hidden units get a dashed outline
   instead of disappearing, and each decision is logged in the page console with the
   prefix `[calmuse]`. Shelves that match no rule are logged as "unrecognized shelf".
3. Find the leaking element. Note its `role`, `data-ad-rendering-role`, `aria-haspopup`, `href`
   pattern and place. Never use its `aria-label` or text (they change with the language) or
   Facebook's generated class names (lint fails on them).

Use a test account where possible. Do not post, react or change account settings
while investigating.

## 2. Capture a fixture

```sh
scripts/capture-fixture.sh <name> '<JS expression returning the element>'
```

It needs `agent-browser` with a logged-in session. The capture runs through
[`src/shared/sanitize.ts`](../src/shared/sanitize.ts), which keeps only
structure, known labels and safe URL parts. Names become `Person`, text becomes
`Text`, images become `data:,`. Then:

- read the saved file in `tests/fixtures/` and confirm no real name or message is
  left (no test can spot a name);
- run `npm test`: `tests/fixtures-clean.test.ts` fails on Facebook image URLs, long
  numeric IDs, tracking-token values, scripts, class names and unknown link hosts.

## 3. Fix

- A static element (top bar, rails, Stories, buttons): change its entry in
  `STATIC_HIDE_SELECTORS`.
- A feed unit (ads, shelves): change the detector, and add the fixture to
  `tests/detectors.test.ts` with the expected verdict, plus `tests/feed-filter.test.ts`
  or the fake feed in `e2e/fake-facebook.ts` when the scroll behavior matters.
- The reading page looks like normal Facebook again: check `TAB_BAR` and
  `LAYOUT_HIDE_SELECTORS` in `selectors.ts` and the column rules in `src/content/styles/reading.css`
  against the "Reading layout" facts in the recon file. Until it is fixed, users can turn the
  page off in the popup.
- A theme surface that keeps Facebook's colors: find the variable that paints it (the
  computed `background-color` of the element and the stylesheet rule that sets it) and
  map it in `src/content/styles/theme.css`. `tests/theme.test.ts` checks contrast.
- Update `docs/selector-recon.md` with the new fact and the date.

## 4. Verify

```sh
npm run typecheck && npm run lint && npm test
npm run build && npx playwright test
```

Then load the build on the live site and rerun the affected rows of
[qa-checklist.md](./qa-checklist.md).

## 5. Release

1. Bump `version` in `package.json` (patch for selector fixes).
2. `npm run build && npm run zip` writes `calmuse-<version>.zip`.
3. Send it to the existing [Calmuse item](https://chromewebstore.google.com/detail/calmuse/elmgkffgjkeamalglpchfejffhplilnf):
   - `npm run store -- status` shows what is live and what is waiting for review.
   - `npm run store -- cancel` withdraws a version still waiting for review.
   - `npm run store -- upload` sends `calmuse-<version>.zip` as a draft.
   - `npm run store -- submit` sends the draft for review; it goes live once approved.

   The API cannot change the description, screenshots or privacy answers. Edit those in the
   [developer dashboard](https://chrome.google.com/webstore/devconsole), and keep
   [store/listing.md](../store/listing.md) in step.
4. After approval, tag the release: `git tag v<version> && git push origin v<version>`.

### Store access (once per computer)

The commands use a Google service account. Steps follow
[Google's guide](https://developer.chrome.com/docs/webstore/service-accounts):

1. In the [Google Cloud Console](https://console.cloud.google.com), create a project and enable the **Chrome Web Store API**.
2. Create a service account with no roles, then add a **JSON key** to it.
3. In the developer dashboard, under **Publisher > Settings > Service account**, add the service account's email.
4. Save the key as `~/.config/calmuse/store-key.json`, and the publisher ID (dashboard, **Publisher > Settings**) as
   plain text in `~/.config/calmuse/publisher-id`. Run `chmod 600 ~/.config/calmuse/*`.

The key can publish to every extension of the publisher. Never commit or share it. If it leaks, delete it in the
Google Cloud Console and create a new one.

---
phase: 10
title: "Phase 10: Web Store release"
status: in-progress
priority: P1
effort: "0.5d + review wait"
dependencies: [9]
---

# Phase 10: Web Store release

## Overview

Package, document and publish Calmuse on the Chrome Web Store, and set up the
maintenance loop for when Facebook changes its markup.

## Requirements

- No Meta trademarks: no "Facebook" in the extension's name and no Facebook logo
  in the icon or screenshots. The description may say "for Facebook" as a
  descriptive reference; check the current Web Store branding policy before submitting.
- The privacy policy states that no data is collected, settings are stored in
  `chrome.storage.sync`, and nothing is sent anywhere.
- Each permission has a written justification for the Web Store's privacy tab.

## Files to create / modify

- Create: `/home/bim-dev/projects/calmuse/README.md`: what it does, install, development, build.
- Create: `/home/bim-dev/projects/calmuse/docs/privacy-policy.md`: also hosted publicly (for example GitHub Pages), since the Web Store needs a URL.
- Create: `/home/bim-dev/projects/calmuse/docs/maintenance-runbook.md`: what to do when something leaks through. Reproduce in debug mode, capture and sanitize a fixture, fix `selectors.ts` or the detectors, run the tests, bump the version, publish.
- Create: `/home/bim-dev/projects/calmuse/store/`: listing text, 1280×800 screenshots (taken with a test account or blurred), and a 440×280 promo tile.
- Replace: `/home/bim-dev/projects/calmuse/public/icons/*`: final icon art.
- Modify: `/home/bim-dev/projects/calmuse/src/manifest.ts`: version `1.0.0`, description.

## Implementation steps

1. Final icons and store graphics. Screenshots must show no real people's names or faces.
2. Write the README, privacy policy and maintenance runbook.
3. `npm run build && npm run zip`, then load the zip unpacked once more as a smoke test.
4. Register a Chrome Web Store developer account (one-time fee; the user does this), fill in the listing and privacy tab, and submit.
5. After approval, tag `v1.0.0` in git.

## Todo

- [x] Icons and store graphics (a feed screenshot still needs a test account)
- [x] README, privacy policy (hosted) and maintenance runbook (the policy URL is live)
- [x] Release zip, with a smoke test
- [x] Developer account and submission (user action). Version 1.0.0 went live on 2026-12-22: <https://chromewebstore.google.com/detail/calmuse/elmgkffgjkeamalglpchfejffhplilnf>
- [ ] Tag the release (`v1.0.0`)
- [ ] Run the live QA checklist on the installed store build

## Success criteria

- The submitted package passes Web Store review.
- The installed store build passes the live QA checklist from phase 9.

## After launch

- Watch the store reviews and GitHub issues for leaks.
- v1.1: Vietnamese interface support (add `locale/vi.ts`, choose the locale from `<html lang>`).

---
phase: 9
title: "Phase 9: Testing and QA"
status: done
priority: P1
effort: "1d"
dependencies: [3, 4, 5, 6, 7, 8]
---

# Phase 9: Testing and QA

## Overview

Prove every acceptance criterion: automated tests against fixtures, plus a
structured manual QA pass on live Facebook, since Facebook's terms and its bot
detection make automated tests against the live site a bad idea.

## Test layers

1. **Unit (Vitest + jsdom):** settings, applying settings, detectors, router path matching, guards. These already exist from earlier phases; fill any gaps.
2. **Extension end-to-end (Playwright with the built extension loaded through `--load-extension`, headed Chromium):** serve the sanitized fixtures from a local page whose URL is mapped through Playwright's `route()`, so the content script matches `www.facebook.com`. Covers:
   - every hide rule, including the `:has()` rules jsdom cannot check;
   - the feed filter on a simulated scrolling feed (append fixture units over time);
   - the interstitial and the Messenger intercept;
   - toggling popup switches changes the page with no reload;
   - no flash: a screenshot taken at first paint has no hidden elements visible.
3. **Manual live QA:** a checklist in `docs/qa-checklist.md` covering every success criterion in `plan.md`, run on a real logged-in account in light and dark, with reading mode on and off.

## Files to create

- `/home/bim-dev/projects/calmuse/playwright.config.ts`
- `/home/bim-dev/projects/calmuse/e2e/*.spec.ts`
- `/home/bim-dev/projects/calmuse/docs/qa-checklist.md`

## Todo

- [ ] Fill unit test gaps (aim for full branch coverage of detectors and the router). 216 unit tests cover every detector verdict and router path; coverage was not measured (no coverage tool installed)
- [x] Playwright setup with the extension loaded and fixture routing
- [x] End-to-end specs for every hide rule, the feed filter, navigation and the popup
- [x] Live QA checklist written and run, with results recorded
- [x] Performance check: filter cost per batch, no layout thrash

## Success criteria

- `npm test` and `npx playwright test` pass.
- Every row of the live QA checklist passes, or has a recorded fix.
- No console errors from Calmuse during a 5-minute live browsing session.

---
phase: 5
title: "Popup, docs and live QA"
status: in-progress
priority: P1
effort: "4h"
dependencies: [1, 2, 3, 4]
---

# Phase 5: Popup, docs and live QA

## Goal
Finish the settings popup, correct the public text, and prove the build on the live site.

## Files
- Modify: `src/popup/*`, `README.md`, `store/listing.md`, `docs/*`, `package.json`, `package-lock.json`
- Test: `tests/popup.test.ts`, `e2e/content.spec.ts`

## Steps
1. Popup: "Open Home on" list and the "Reading layout" switch.
2. Remove "Friends feed" as the headline claim from the README, store text and package description.
3. Update the privacy policy (new settings), selector recon, runbook and QA checklist.
4. Version 1.1.0.
5. Run the QA checklist live, read-only, in light and dark.

## Verification
- `npm run typecheck && npm run lint && npm test && npm run build && npx playwright test`
- `docs/qa-checklist.md` has a dated result for the new build.

Uploading to the Chrome Web Store stays a user action.

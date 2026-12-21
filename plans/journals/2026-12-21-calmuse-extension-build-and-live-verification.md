---
title: Calmuse extension build and live verification
date: 2026-12-21
summary: Built the Calmuse MV3 extension from the roadmap plan; live checks found and fixed four gaps
---

# Calmuse extension build and live verification

## What was built

Calmuse, a Manifest V3 Chrome extension, from an empty folder through phases 1–9 of
the roadmap plan, plus the phase 10 docs, store graphics and release zip.

## Decisions

- **Plain Vite instead of CRXJS.** CRXJS 3 failed on Vite 8 and injects content
  scripts asynchronously, which would let hidden elements flash on first paint.
  `scripts/build.ts` runs two Vite builds and writes the manifest and CSS itself.
- **Hide by default in CSS, opt out by attribute.** Settings only turn rules off, and a
  copy is cached in the page's localStorage so it applies before `chrome.storage` answers.
- **The Home redirect waits for stored settings.** Redirecting from the cache alone sent
  users to a stale feed tab right after they changed it.

## What the live site taught us

- Ads appear on the Friends feed too, often at position 1, and their label can be
  shuffled letters with U+034F joiners instead of SVG glyphs. Text matching is useless;
  the signal that held on 17 ads and over 200 posts is structural: the ad's tracking
  link has `__cft__` but no `__tn__`.
- On chronological feeds the author heading is `h3`, the same level as shelf titles, so
  headings cannot tell posts from shelves. The "Actions for this post by" label can.
- Facebook paints the search box, round buttons, selected tab and dialog backdrop with
  variables outside the core set; dark mode needed four more mappings.
- A reel post's Comment button opens `/reel/<id>`, and Facebook moves focus to the player
  behind the interstitial. The interstitial now holds focus and swallows keys.

## Left open

- Log out and the settings link were not clicked live; Facebook's own dark-mode switch
  was not tried.
- Web Store developer account, submission and the release tag are the user's steps.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.

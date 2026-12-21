---
phase: 4
title: "Phase 4: Feed filters"
status: done
priority: P1
effort: "1.5d"
dependencies: [2, 3]
---

# Phase 4: Feed filters

## Overview

Remove Sponsored posts, Reels shelves and "People you may know" shelves from the
feed as it loads. Recon (see `docs/selector-recon.md`) showed that the
chronological feeds Calmuse opens by default contain none of these, so this phase
is the **backup layer** for the main feed and for when Facebook changes the feeds.

## Confirmed DOM facts this design depends on

- There is no `[role="feed"]`. Each unit contains `div[aria-posinset][data-focus="feed_story"]`.
- The feed is virtualized: units far from view are emptied (no `h4`, height under 50 px) and refilled later.
- Shelves have an `h3` title (`Reels`, `People you may know`). Posts have an `h4` author.
- The in-feed "Sponsored" label is an SVG glyph drawing, so there is no text to match.

## Design

- `feed-filter.ts`:
  - One `MutationObserver` on `[role="main"]` (subtree). For each mutation batch
    (in `requestAnimationFrame`), find `[aria-posinset][data-focus="feed_story"]`
    nodes and resolve each one to its **unit** (the ancestor whose parent holds the other units).
  - Detectors run on a unit only when it is filled (contains an `h3` or `h4`). A
    `WeakMap<Element, verdict>` caches the result; the cache entry is cleared when
    the unit's `h3`/`h4` changes (Facebook reuses unit nodes).
- `detectors.ts`: `(unit: Element) => RuleKey | null`, in order:
  - `reelsShelf`: the `h3` text, normalized (with U+200B and similar removed), equals `en.reels`; or the unit holds 3+ `a[href*="/reel/"]` with no `h4`.
  - `peopleYouMayKnow`: the normalized `h3` text equals `en.peopleYouMayKnow`.
  - `sponsored`: structural signals confirmed in phase 2 when an ad sample is
    captured (candidates: the subtitle link's `__tn__` value, an `l.facebook.com`
    outbound link in the header). Until then, this detector returns `null`, and
    ads are kept out by the chronological feed.
- A matched unit gets `data-cm-hidden="<rule>"`, and CSS hides it. Units are not
  removed, so Facebook's virtual list stays stable.
- Each detector checks its own `Settings.hide` key. Turning a rule off removes the attribute from every unit it hid.
- Debug mode (`settings.debug`): outlines matched units instead of hiding them, and logs each decision.
- Right-rail ads are **not** handled here. They are static CSS in phase 3 (`[aria-label$="sponsored content"]`).

## Files to create / modify

- Create: `/home/bim-dev/projects/calmuse/src/content/feed-filter.ts`
- Create: `/home/bim-dev/projects/calmuse/src/content/detectors.ts`
- Create: `/home/bim-dev/projects/calmuse/src/content/text.ts`: `normalizeLabel()` (trims, removes zero-width characters, collapses whitespace).
- Modify: `/home/bim-dev/projects/calmuse/src/content/styles/hide.css`: the `[data-cm-hidden]` rule and the debug outline.
- Modify: `/home/bim-dev/projects/calmuse/src/content/early.ts`: start the filter once `[role="main"]` exists.
- Create: `/home/bim-dev/projects/calmuse/tests/detectors.test.ts`: every phase 2 fixture, positives and negatives (friend post, group post, page post, emptied virtual unit).

## Todo

- [x] `normalizeLabel()` with tests (zero-width and whitespace cases)
- [x] Find units and resolve them, aware of the virtual list
- [x] Reels and PYMK detectors with fixture tests
- [x] Sponsored detector from the phase 2 ad sample (or `null` with a TODO in the runbook). Signal: a tracking link with `__cft__` but no `__tn__`; works for both label styles (SVG glyphs, shuffled text)
- [x] Toggle each rule without a reload
- [x] Debug outline and logging
- [x] Live soak on the **main** feed (`/`, redirect off): zero misses, zero false positives in 50 posts. Two runs (82 and 71 posts): shelves hidden, no false positives. No ads appeared in those runs; ads were caught live on the Friends feed, and the signal was checked on 15 main-feed ads

## Success criteria

- `tests/detectors.test.ts` passes for every fixture.
- In the live soak on the main feed, no Reels or PYMK shelf is visible, and no friend, group or page post is hidden by mistake.
- No visible scrolling stutter. Filter time per batch stays under 4 ms in the DevTools performance panel.

## Risks

- Ads on the main feed cannot be detected by text. Mitigation: the chronological feed is on by default; the structural detector ships when a sample exists.
- Facebook reuses unit nodes when scrolling. The cache is keyed on content, not only on the node.

---
title: Calmuse roadmap and live Facebook DOM recon
date: 2026-12-21
summary: "Planned the 10-phase Calmuse roadmap and checked Facebook's live DOM, which overturned three assumptions."
---

# Calmuse roadmap and live Facebook DOM recon

## What happened
- Wrote the 10-phase roadmap at `plans/261221-1523-calmuse-extension-roadmap/plan.md`, from the accepted brainstorm contract.
- Inspected a logged-in Facebook session, read only, with agent-browser (headed Chromium under WSLg, local recon profile outside the repo). Findings are in `docs/selector-recon.md`.

## Assumptions the recon overturned
- `[role="feed"]` no longer exists. Feed units are found through `[aria-posinset][data-focus="feed_story"]`, and the feed empties units that scroll far out of view.
- The in-feed "Sponsored" subtitle is drawn as SVG glyphs (`<use href="#SvgWml…">`), surrounded by `[aria-hidden][data-0..19]` decoys. Text matching cannot find it.
- `www.facebook.com` redirects to `web.facebook.com`, so host permissions must match `*.facebook.com`.

## Other findings
- Right-rail ads have a stable hook: `[aria-label$="sponsored content"]`.
- The chronological feeds (`/?filter=…&sk=h_chr`) showed no Reels boxes, People You May Know boxes or ads in about 30 posts each.

## Decision
- The Friends feed has no group posts. The user chose Friends as the default, with Facebook's feed tabs left visible and the last chosen tab remembered.

## Next steps
- Phase 2 remaining: capture an in-feed ad sample, record Facebook's dark mode values and save sanitized fixtures.
- Then build phase 1 with `/ak-cook`.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.

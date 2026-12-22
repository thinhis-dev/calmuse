---
phase: 4
title: "Menu and Aa panel"
status: completed
priority: P1
effort: "1d"
dependencies: [1, 3]
---

# Phase 4: Menu and Aa panel

## Goal
Add the round menu button and the Aa reading controls from the sketch.

## Files
- Create: `src/content/shell.ts`, `src/content/styles/shell.css`, `src/content/post-keys.ts`
- Modify: `src/content/early.ts`
- Test: `tests/shell.test.ts`, `tests/post-keys.test.ts`, `e2e/content.spec.ts`

## Steps
1. Mount both controls in a shadow root while the layout is on.
2. Menu: All, Friends, Groups, Pages, Saved, Messenger, with the current feed marked.
3. Panel: font, custom font name, size, spacing, width, theme. Preview while dragging; save when the change ends.
4. J and K jump to the next and previous visible post, and are ignored while typing.
5. Keyboard: Escape closes, focus returns to the button, every control has a label.

## Verification
- `npm test`, `npx playwright test`
- Changes apply at once and survive a reload.

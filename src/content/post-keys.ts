import { ATTR_HIDDEN } from './apply-settings.ts';
import { FEED_STORY } from './selectors.ts';

/** Space left above a post after a jump, in px. */
export const JUMP_MARGIN = 24;
/** A post this close to the jump position counts as the current one. */
const TOLERANCE = 8;

/** How far to scroll to reach the next (1) or previous (-1) post, or null at the end. */
export function jumpDistance(tops: readonly number[], direction: 1 | -1): number | null {
  const offsets = tops.map((t) => t - JUMP_MARGIN);
  const target = direction === 1 ? offsets.find((o) => o > TOLERANCE) : offsets.findLast((o) => o < -TOLERANCE);
  return target ?? null;
}

function isTyping(event: KeyboardEvent): boolean {
  // composedPath sees through the shadow root that holds the Calmuse controls.
  const target = event.composedPath()[0];
  return target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select, [contenteditable="true"], [role="textbox"]'));
}

/** J and K jump to the next and previous post. Replaces Facebook's own J/K, which also stops at hidden units. */
export function watchPostKeys(isActive: () => boolean, doc: Document = document): void {
  const view = doc.defaultView!;
  view.addEventListener(
    'keydown',
    (event) => {
      const direction = event.key === 'j' ? 1 : event.key === 'k' ? -1 : null;
      if (!direction || event.ctrlKey || event.metaKey || event.altKey || isTyping(event) || !isActive()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const tops = [...doc.querySelectorAll(FEED_STORY)].filter((el) => !el.closest(`[${ATTR_HIDDEN}]`)).map((el) => el.getBoundingClientRect().top);
      const distance = jumpDistance(tops, direction);
      if (distance !== null) view.scrollBy({ top: distance });
    },
    true,
  );
}

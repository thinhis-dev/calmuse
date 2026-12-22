import { isBlockedPath } from '../shared/urls.ts';

/**
 * Leaves a covered section for the page the reader came from. Facebook keeps that page
 * loaded behind a video, so stepping back in history restores the exact scroll position;
 * loading the feed again would lose it. Returns false when there is nothing to go back to.
 *
 * Facebook replaces the history entry for each next reel, but this looks for the last page
 * outside the blocked sections rather than assuming a single step.
 */
export function returnToReading(nav: Navigation | undefined): boolean {
  const current = nav?.currentEntry;
  if (!nav || !current) return false;
  const target = nav
    .entries()
    .slice(0, current.index)
    .reverse()
    .find((entry) => entry.url !== null && !isBlockedPath(new URL(entry.url).pathname));
  // An entry from another document would load from scratch, like opening the feed does.
  if (!target?.sameDocument) return false;
  nav.traverseTo(target.key);
  return true;
}

/**
 * One MutationObserver for the whole content script. Mutations are batched to one
 * callback per animation frame, so Facebook's constant DOM churn costs one pass per frame.
 * Our own attribute changes (data-cm-*) are not observed, so callbacks cannot loop.
 */
export function watchDom(callback: () => void, doc: Document = document): () => void {
  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      callback();
    });
  };
  const observer = new MutationObserver(schedule);
  // Facebook swaps whole subtrees, and rewrites links when it reuses feed units.
  observer.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  schedule();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

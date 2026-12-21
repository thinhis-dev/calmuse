import { MESSENGER_BUTTON } from './selectors.ts';

/**
 * Opens the full Messages page instead of the chat popup. Facebook opens the
 * popup from its own handlers, so Calmuse listens first (capture phase on the
 * window) and stops the event before it reaches them. Enter and Space on the
 * focused button are handled the same way.
 */
export function interceptMessenger(isEnabled: () => boolean, openMessages: () => void, win: Window = window): () => void {
  const matches = (event: Event) => isEnabled() && event.target instanceof Element && event.target.closest(MESSENGER_BUTTON) !== null;
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  // Facebook may act on press as well as on click: swallow the whole gesture.
  const swallow = (event: Event) => {
    if (matches(event)) stop(event);
  };
  const onClick = (event: Event) => {
    if (!matches(event)) return;
    stop(event);
    openMessages();
  };
  const onKey = (event: KeyboardEvent) => {
    if ((event.key !== 'Enter' && event.key !== ' ') || !matches(event)) return;
    stop(event);
    if (event.type === 'keydown') openMessages();
  };
  const pressEvents = ['pointerdown', 'mousedown', 'pointerup', 'mouseup'] as const;
  for (const type of pressEvents) win.addEventListener(type, swallow, true);
  win.addEventListener('click', onClick, true);
  win.addEventListener('keydown', onKey, true);
  win.addEventListener('keyup', onKey, true);
  return () => {
    for (const type of pressEvents) win.removeEventListener(type, swallow, true);
    win.removeEventListener('click', onClick, true);
    win.removeEventListener('keydown', onKey, true);
    win.removeEventListener('keyup', onKey, true);
  };
}

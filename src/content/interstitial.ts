import type { Settings } from '../shared/settings.ts';
import { isBlockedPath } from '../shared/urls.ts';

export const OVERLAY_ID = 'calmuse-interstitial';
export const ATTR_BLOCKED = 'data-cm-blocked';

export function shouldBlock(pathname: string, settings: Settings, allowedPath: string | null): boolean {
  return settings.blockPages && isBlockedPath(pathname) && pathname !== allowedPath;
}

/**
 * Covers Reels, Marketplace, Gaming and Watch with a calm full-screen panel.
 * The page underneath stays as it is (only covered) and its videos are held paused.
 * "Continue anyway" allows the current path until the route changes.
 */
export class Interstitial {
  private allowedPath: string | null = null;
  private readonly doc: Document;
  private readonly goToFeed: () => void;

  constructor(goToFeed: () => void, doc: Document = document) {
    this.goToFeed = goToFeed;
    this.doc = doc;
  }

  /** Call at document_start, on every route change and when settings change. */
  update(pathname: string, settings: Settings): void {
    if (this.allowedPath !== null && pathname !== this.allowedPath) this.allowedPath = null;
    if (shouldBlock(pathname, settings, this.allowedPath)) this.show();
    else this.hide();
  }

  isShown(): boolean {
    return this.doc.getElementById(OVERLAY_ID) !== null;
  }

  private readonly holdPaused = (event: Event) => {
    if (event.target instanceof HTMLMediaElement) event.target.pause();
  };

  /** A modal dialog keeps focus: Facebook moves focus to its player behind the overlay. */
  private readonly keepFocus = (event: FocusEvent) => {
    const overlay = this.doc.getElementById(OVERLAY_ID);
    if (overlay && event.target instanceof Node && !overlay.contains(event.target)) overlay.querySelector('button')?.focus();
  };

  /**
   * Facebook's keyboard shortcuts (next reel, play) must not act on the covered page.
   * Only propagation stops: Tab and Enter still work on the overlay's buttons.
   */
  private readonly swallowKeys = (event: KeyboardEvent) => {
    event.stopImmediatePropagation();
  };

  private show(): void {
    if (this.isShown()) return;
    const overlay = this.build();
    // <body> may not exist yet at document_start; <html> always does.
    this.doc.documentElement.append(overlay);
    this.doc.documentElement.setAttribute(ATTR_BLOCKED, '');
    this.doc.addEventListener('play', this.holdPaused, true);
    this.doc.addEventListener('focusin', this.keepFocus, true);
    this.doc.defaultView?.addEventListener('keydown', this.swallowKeys, true);
    this.doc.querySelectorAll('video, audio').forEach((m) => (m as HTMLMediaElement).pause());
    overlay.querySelector('button')?.focus();
  }

  private hide(): void {
    this.doc.getElementById(OVERLAY_ID)?.remove();
    this.doc.documentElement.removeAttribute(ATTR_BLOCKED);
    this.doc.removeEventListener('play', this.holdPaused, true);
    this.doc.removeEventListener('focusin', this.keepFocus, true);
    this.doc.defaultView?.removeEventListener('keydown', this.swallowKeys, true);
  }

  private continueAnyway(): void {
    this.allowedPath = this.doc.location?.pathname ?? null;
    this.hide();
  }

  private build(): HTMLElement {
    const d = this.doc;
    const overlay = d.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', `${OVERLAY_ID}-title`);

    const panel = d.createElement('div');
    panel.className = 'cm-panel';
    const title = d.createElement('h1');
    title.id = `${OVERLAY_ID}-title`;
    title.textContent = 'This section is hidden by Calmuse';
    const text = d.createElement('p');
    text.textContent = 'Reels, Marketplace, Gaming and Watch are switched off to keep your feed calm.';
    const actions = d.createElement('div');
    actions.className = 'cm-actions';
    const back = d.createElement('button');
    back.type = 'button';
    back.className = 'cm-primary';
    back.textContent = 'Back to feed';
    back.addEventListener('click', () => this.goToFeed());
    const cont = d.createElement('button');
    cont.type = 'button';
    cont.textContent = 'Continue anyway';
    cont.addEventListener('click', () => this.continueAnyway());
    actions.append(back, cont);
    panel.append(title, text, actions);
    overlay.append(panel);
    return overlay;
  }
}

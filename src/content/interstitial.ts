import type { Settings } from '../shared/settings.ts';
import { isBlockedPath, singleVideo } from '../shared/urls.ts';

export const OVERLAY_ID = 'calmuse-interstitial';
export const ATTR_BLOCKED = 'data-cm-blocked';

/** What the reader is asked: about a whole section, or about the video after the one they opened. */
type Kind = 'section' | 'nextVideo';

const COPY: Readonly<Record<Kind, { title: string; text: string; proceed: string }>> = {
  section: {
    title: 'This section is hidden by Calmuse',
    text: 'Reels, Marketplace, Gaming and Watch are switched off to keep your feed calm.',
    proceed: 'Continue anyway',
  },
  nextVideo: {
    title: 'Keep scrolling videos?',
    text: 'You have left the video you opened. The next ones are picked by Facebook to keep you here.',
    proceed: 'Watch this one',
  },
};

/**
 * Covers Reels, Marketplace, Gaming and Watch with a calm full-screen panel.
 * A single video the reader opened is allowed; moving on to the next one is not.
 * The page underneath stays as it is (only covered) and its videos are held paused.
 * The proceed button allows the current page or video until the route changes.
 */
export class Interstitial {
  /** The page or video allowed right now, or null. */
  private allowed: string | null = null;
  private inSection = false;
  private current: string | null = null;
  private readonly doc: Document;
  private readonly goToFeed: () => void;

  constructor(goToFeed: () => void, doc: Document = document) {
    this.goToFeed = goToFeed;
    this.doc = doc;
  }

  /** Call at document_start, on every route change and when settings change. */
  update(url: URL, settings: Settings): void {
    if (!isBlockedPath(url.pathname)) {
      this.inSection = false;
      this.allowed = null;
      this.hide();
      return;
    }
    const video = singleVideo(url);
    this.current = video ?? url.pathname;
    // Only a video opened from outside is the reader's choice: Facebook turns /reel/ and
    // /watch/ into a video of its own choosing.
    if (!this.inSection) this.allowed = video;
    this.inSection = true;
    if (settings.blockPages && this.current !== this.allowed) this.show(video ? 'nextVideo' : 'section');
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

  private show(kind: Kind): void {
    if (this.isShown()) return;
    const overlay = this.build(kind);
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

  private proceed(): void {
    this.allowed = this.current;
    this.hide();
  }

  private build(kind: Kind): HTMLElement {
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
    title.textContent = COPY[kind].title;
    const text = d.createElement('p');
    text.textContent = COPY[kind].text;
    const actions = d.createElement('div');
    actions.className = 'cm-actions';
    const back = d.createElement('button');
    back.type = 'button';
    back.className = 'cm-primary';
    back.textContent = 'Back to feed';
    back.addEventListener('click', () => this.goToFeed());
    const cont = d.createElement('button');
    cont.type = 'button';
    cont.textContent = COPY[kind].proceed;
    cont.addEventListener('click', () => this.proceed());
    actions.append(back, cont);
    panel.append(title, text, actions);
    overlay.append(panel);
    return overlay;
  }
}

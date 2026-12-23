import type { Settings } from '../shared/settings.ts';
import { ISSUES_URL } from '../shared/urls.ts';
import { ATTR_DEBUG } from './apply-settings.ts';
import { buildReport, feedUnits, type Problem } from './report.ts';
import reportCss from './styles/report.css?inline';

export const REPORTER_ID = 'calmuse-report';

const PICK_TEXT: Readonly<Record<Exclude<Problem, 'pageBroken'>, string>> = {
  shouldBeHidden: 'Click the ad or box that should be hidden. You can scroll first.',
  shouldBeShown: 'Hidden posts are back with a dashed outline. Click the one that should show, or the post with something missing.',
};

// Static markup only: nothing from the page is ever put into HTML.
const TEMPLATE = `
<div id="shield" hidden></div>
<div id="box" hidden></div>
<div id="panel" role="dialog" aria-labelledby="title">
  <header><h2 id="title">Report a problem</h2><button type="button" id="close" aria-label="Close">×</button></header>
  <div class="step" id="choose">
    <button type="button" data-problem="shouldBeHidden">Something should be hidden</button>
    <button type="button" data-problem="shouldBeShown">Something should not be hidden</button>
    <button type="button" data-problem="pageBroken">The page looks broken</button>
  </div>
  <div class="step" id="pick" hidden>
    <p id="pick-text"></p>
    <button type="button" id="back">Back</button>
  </div>
  <div class="step" id="preview" hidden>
    <div class="row" id="area">
      <button type="button" id="smaller">Smaller area</button>
      <button type="button" id="larger">Larger area</button>
      <button type="button" id="again">Pick again</button>
    </div>
    <p>Names, post text, photos and IDs are replaced. Read it before you share it: a name could still slip through.</p>
    <textarea id="report" readonly spellcheck="false" aria-label="Report"></textarea>
    <div class="row">
      <button type="button" id="copy">Copy</button>
      <button type="button" id="save" class="primary">Save file</button>
    </div>
    <p id="status" role="status"></p>
    <p class="hint">Calmuse sends nothing. To share the report, attach the file to a <a href="${ISSUES_URL}" target="_blank" rel="noopener">GitHub issue</a>, which anyone can read.</p>
  </div>
</div>`;

const isPageRoot = (el: Element) => el === el.ownerDocument.body || el === el.ownerDocument.documentElement;

/** The element and everything around it that is still smaller than the whole page. */
export function pickChain(target: Element): Element[] {
  const chain: Element[] = [];
  for (let e: Element | null = target; e && !isPageRoot(e) && !e.matches('[role="main"]') && !e.querySelector('[role="main"]'); e = e.parentElement) chain.push(e);
  return chain;
}

/**
 * The part of the chain the user most likely means: the whole post, or when no post is
 * recognized (the very thing being reported), the nearest box with a heading and buttons.
 */
export function likelyPick(chain: readonly Element[], units: Iterable<Element>): number {
  const all = new Set(units);
  const unit = chain.findIndex((e) => all.has(e));
  if (unit >= 0) return unit;
  // A post's header alone has a few buttons; with Like, Comment and Share it is the whole post.
  for (const buttons of [5, 1]) {
    const card = chain.findIndex((e) => e.querySelector('h2, h3, h4, [role="heading"]') && e.querySelectorAll('[role="button"], button').length >= buttons);
    if (card >= 0) return card;
  }
  return Math.max(chain.findIndex((e) => e.matches('[role], [aria-label]')), 0);
}

export interface ReporterDeps {
  getSettings: () => Settings;
  version: () => string;
  /** Puts the page's attributes back to what the settings say. */
  restorePage: () => void;
}

/** The "Report a problem" panel: choose what is wrong, click it, read the report, then copy or save it. */
export class Reporter {
  private host: HTMLElement | null = null;
  private root: ShadowRoot | null = null;
  private problem: Problem = 'pageBroken';
  private chain: Element[] = [];
  private index = 0;
  private pointer: { x: number; y: number } | null = null;
  private readonly deps: ReporterDeps;
  private readonly doc: Document;

  constructor(deps: ReporterDeps, doc: Document = document) {
    this.deps = deps;
    this.doc = doc;
  }

  open(): void {
    if (!this.host) this.build();
    if (!this.host!.isConnected) {
      this.doc.documentElement.append(this.host!);
      this.view.addEventListener('keydown', this.onKey, true);
      this.view.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
    }
    this.show('choose');
  }

  close(): void {
    this.show('choose');
    this.view.removeEventListener('keydown', this.onKey, true);
    this.view.removeEventListener('scroll', this.onScroll, true);
    this.host?.remove();
    // Do not keep the page's elements, or the report, in memory.
    this.get<HTMLTextAreaElement>('report').value = '';
  }

  private get view(): Window {
    return this.doc.defaultView!;
  }

  private get<T extends HTMLElement>(id: string): T {
    return this.root!.getElementById(id) as T;
  }

  private build(): void {
    this.host = this.doc.createElement('div');
    this.host.id = REPORTER_ID;
    this.root = this.host.attachShadow({ mode: 'open' });
    const style = this.doc.createElement('style');
    style.textContent = reportCss;
    this.root.innerHTML = TEMPLATE;
    this.root.prepend(style);

    const on = (id: string, action: () => void) => this.get(id).addEventListener('click', action);
    for (const button of this.root.querySelectorAll<HTMLElement>('[data-problem]')) button.addEventListener('click', () => this.start(button.dataset.problem as Problem));
    on('close', () => this.close());
    on('back', () => this.show('choose'));
    on('again', () => this.show('pick'));
    on('smaller', () => this.resize(-1));
    on('larger', () => this.resize(1));
    on('copy', () => void this.copy());
    on('save', () => this.save());
    // The shield covers the page, so a click picks an element and never opens it.
    const shield = this.get('shield');
    shield.addEventListener('pointermove', (event) => this.aim(event.clientX, event.clientY));
    shield.addEventListener('click', (event) => {
      this.aim(event.clientX, event.clientY);
      if (this.chain.length > 0) this.show('preview');
    });
  }

  private readonly onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    // Facebook closes its own dialogs on Escape.
    event.stopImmediatePropagation();
    if (this.get('pick').hidden) this.close();
    else this.show('choose');
  };

  private readonly onScroll = () => {
    if (!this.get('pick').hidden && this.pointer) this.aim(this.pointer.x, this.pointer.y);
    else this.drawBox();
  };

  private start(problem: Problem): void {
    this.problem = problem;
    if (problem === 'pageBroken') {
      this.show('preview');
      return;
    }
    this.get('pick-text').textContent = PICK_TEXT[problem];
    this.show('pick');
  }

  private show(step: 'choose' | 'pick' | 'preview'): void {
    for (const id of ['choose', 'pick', 'preview']) this.get(id).hidden = id !== step;
    this.get('shield').hidden = step !== 'pick';
    this.get('status').textContent = '';
    if (step !== 'preview') {
      this.chain = [];
      this.pointer = null;
    }
    if (step === 'pick' && this.problem === 'shouldBeShown') this.doc.documentElement.setAttribute(ATTR_DEBUG, '');
    if (step === 'preview') {
      this.get('area').hidden = this.chain.length === 0;
      this.writeReport();
    }
    // Only after the report is written: hiding the picked post again would change its size.
    if (step !== 'pick') this.deps.restorePage();
    this.drawBox();
    this.get(step).querySelector<HTMLElement>('button:not([disabled])')?.focus({ preventScroll: true });
  }

  /** Points at what is under the cursor. */
  private aim(x: number, y: number): void {
    this.pointer = { x, y };
    const target = this.doc.elementsFromPoint(x, y).find((e) => e !== this.host && !isPageRoot(e));
    this.chain = target ? pickChain(target) : [];
    this.index = likelyPick(this.chain, feedUnits(this.doc).keys());
    this.drawBox();
  }

  private get picked(): Element | null {
    return this.chain[this.index] ?? null;
  }

  private resize(step: 1 | -1): void {
    this.index = Math.min(Math.max(this.index + step, 0), this.chain.length - 1);
    this.drawBox();
    this.writeReport();
  }

  private drawBox(): void {
    const frame = this.get('box');
    const rect = this.picked?.isConnected ? this.picked.getBoundingClientRect() : null;
    frame.hidden = !rect || rect.width === 0;
    if (!rect) return;
    Object.assign(frame.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  }

  private writeReport(): void {
    const report = buildReport({ problem: this.problem, picked: this.picked, settings: this.deps.getSettings(), version: this.deps.version() }, this.doc);
    const text = this.get<HTMLTextAreaElement>('report');
    text.value = JSON.stringify(report, null, 2);
    text.scrollTop = 0;
    this.get<HTMLButtonElement>('smaller').disabled = this.index <= 0;
    this.get<HTMLButtonElement>('larger').disabled = this.index >= this.chain.length - 1;
    this.get('status').textContent = '';
  }

  private async copy(): Promise<void> {
    const text = this.get<HTMLTextAreaElement>('report');
    const status = this.get('status');
    try {
      await this.view.navigator.clipboard.writeText(text.value);
      status.textContent = 'Copied.';
    } catch {
      // The page's own policy can block the clipboard.
      status.textContent = 'Chrome did not allow copying here. Use Save file instead.';
    }
  }

  private save(): void {
    const url = URL.createObjectURL(new Blob([this.get<HTMLTextAreaElement>('report').value], { type: 'text/plain' }));
    const link = this.doc.createElement('a');
    link.href = url;
    // GitHub issues accept .txt files.
    link.download = `calmuse-report-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    this.get('status').textContent = 'Saved to your downloads.';
  }
}

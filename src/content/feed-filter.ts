import type { Settings } from '../shared/settings.ts';
import { ATTR_HIDDEN } from './apply-settings.ts';
import { detect, isFilled, isPost, shelfTitle, unitSignature, type FeedRule } from './detectors.ts';
import { log, remember } from './log.ts';
import { FEED_STORY, MAIN } from './selectors.ts';

/** A scan this long can make scrolling stutter, so a problem report mentions it. */
const SLOW_SCAN_MS = 50;

interface Verdict {
  signature: string;
  rule: FeedRule | null;
}

function commonAncestor(a: Element, b: Element): Element | null {
  const seen = new Set<Element>();
  for (let e: Element | null = a; e; e = e.parentElement) seen.add(e);
  for (let e: Element | null = b; e; e = e.parentElement) if (seen.has(e)) return e;
  return null;
}

/**
 * Resolves each feed-story marker to its unit: the child of the list that holds
 * all units (their lowest common ancestor). With a single marker there is no
 * list to measure, so the marker itself is the unit.
 */
export function resolveUnits(markers: readonly Element[]): Map<Element, Element> {
  const units = new Map<Element, Element>();
  let list: Element | null = markers[0] ?? null;
  for (const m of markers.slice(1)) list = list && commonAncestor(list, m);
  for (const marker of markers) {
    let unit: Element = marker;
    if (markers.length > 1 && list && list !== marker) {
      while (unit.parentElement && unit.parentElement !== list) unit = unit.parentElement;
    }
    units.set(unit, marker);
  }
  return units;
}

/**
 * Hides Reels shelves, "People you may know" shelves and sponsored posts as the
 * feed loads. Units are marked, never removed, so Facebook's virtual list stays stable.
 */
export class FeedFilter {
  private readonly verdicts = new WeakMap<Element, Verdict>();
  private settings: Settings;
  private readonly doc: Document;

  constructor(settings: Settings, doc: Document = document) {
    this.settings = settings;
    this.doc = doc;
  }

  update(settings: Settings): void {
    this.settings = settings;
    this.scan();
  }

  private enabled(rule: FeedRule): boolean {
    return this.settings.hide[rule];
  }

  /** Judges every filled unit and applies or clears the hidden marker. Runs once per DOM batch. */
  scan(): void {
    const started = performance.now();
    const main = this.doc.querySelector(MAIN);
    if (!main) return;
    const markers = [...main.querySelectorAll(FEED_STORY)];
    for (const [unit, marker] of resolveUnits(markers)) this.judge(unit, marker);
    // A rule switched off must release every unit it hid, including stale ones.
    for (const el of this.doc.querySelectorAll(`[${ATTR_HIDDEN}]`)) {
      const rule = el.getAttribute(ATTR_HIDDEN) as FeedRule;
      if (!this.enabled(rule)) el.removeAttribute(ATTR_HIDDEN);
    }
    const ms = performance.now() - started;
    if (ms > SLOW_SCAN_MS) remember('slow feed scan');
    if (this.settings.debug && ms > 4) log.debug(`feed scan took ${ms.toFixed(1)} ms for ${markers.length} units`);
  }

  private judge(unit: Element, marker: Element): void {
    if (!isFilled(marker)) return;
    const signature = unitSignature(marker);
    let verdict = this.verdicts.get(unit);
    if (!verdict || verdict.signature !== signature) {
      verdict = { signature, rule: detect(marker) };
      this.verdicts.set(unit, verdict);
      this.report(marker, verdict.rule);
    }
    const hide = verdict.rule !== null && this.enabled(verdict.rule);
    if (hide) {
      if (unit.getAttribute(ATTR_HIDDEN) !== verdict.rule) unit.setAttribute(ATTR_HIDDEN, verdict.rule!);
    } else if (unit.hasAttribute(ATTR_HIDDEN)) {
      unit.removeAttribute(ATTR_HIDDEN);
    }
  }

  /** In debug mode, log every decision and any shelf Calmuse does not recognize (a likely miss). */
  private report(marker: Element, rule: FeedRule | null): void {
    if (!this.settings.debug) return;
    const position = marker.getAttribute('aria-posinset') ?? '(no position)';
    if (rule) log.debug(`unit ${position}: ${rule}`);
    // Only shelves: a post's heading is its author's name, which must never be logged.
    else if (!isPost(marker) && shelfTitle(marker)) log.warn(`unit ${position}: unrecognized shelf "${shelfTitle(marker)}" (possible miss)`);
  }
}

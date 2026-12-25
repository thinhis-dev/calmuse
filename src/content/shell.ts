import {
  cleanFontName,
  READING_RANGES,
  type Color,
  type ReadingFont,
  type ReadingSettings,
  type Settings,
  type SettingsPatch,
  type Theme,
} from '../shared/settings.ts';
import { chronologicalFilter, feedPath, MESSAGES_PATH, SAVED_PATH } from '../shared/urls.ts';
import { FEEDS_LINK } from './selectors.ts';
import shellCss from './styles/shell.css?inline';

export const SHELL_ID = 'calmuse-shell';
/** Below this window width the menu would cover the page, so it starts closed. */
const WIDE_ENOUGH_FOR_MENU = 1100;

/** The menu, in display order. Paths are relative, so the visitor stays on www. or web. */
export const MENU: readonly { label: string; path: string }[] = [
  { label: 'All', path: feedPath('all') },
  { label: 'Friends', path: feedPath('friends') },
  { label: 'Favourites', path: feedPath('favorites') },
  { label: 'Groups', path: feedPath('groups') },
  { label: 'Pages', path: feedPath('pages') },
  { label: 'Saved', path: SAVED_PATH },
  { label: 'Messenger', path: MESSAGES_PATH },
];

const FONT_LABELS: Readonly<Record<ReadingFont, string>> = {
  literata: 'Literata',
  'source-serif': 'Source Serif 4',
  lora: 'Lora',
  merriweather: 'Merriweather',
  'be-vietnam': 'Be Vietnam Pro',
  facebook: 'Facebook’s own font',
  custom: 'A font on my computer',
};

const SLIDERS = [
  { key: 'size', label: 'Text size', digits: 0 },
  { key: 'lineHeight', label: 'Line spacing', digits: 2 },
  { key: 'width', label: 'Line width', digits: 0 },
] as const;

const THEMES: readonly [Theme, string][] = [
  ['auto', 'Auto'],
  ['light', 'Light'],
  ['dark', 'Dark'],
];

const COLOR_CHOICES: readonly [Color, string][] = [
  ['brown', 'Brown'],
  ['grey', 'Grey'],
  ['blue', 'Blue'],
];

const segmented = (legend: string, name: string, choices: readonly [string, string][]) =>
  `<fieldset><legend>${legend}</legend><div class="segmented">${choices.map(([value, label]) => `<label><input type="radio" name="${name}" value="${value}"><span>${label}</span></label>`).join('')}</div></fieldset>`;

// Static markup only: nothing from the page or the settings is ever put into HTML.
const TEMPLATE = `
<div class="left" part="left">
  <div class="buttons">
    <button type="button" class="round" id="menu-button" aria-label="Menu" aria-controls="menu"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14"/></svg></button>
    <button type="button" class="round" id="refresh" aria-label="Refresh feed" title="Refresh feed"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 10a6.5 6.5 0 1 1-2-4.700M16.5 2.5v3.5H13"/></svg></button>
  </div>
  <nav id="menu" aria-label="Calmuse menu">${MENU.map(({ label, path }) => `<a href="${path.replaceAll('&', '&amp;')}">${label}</a>`).join('')}</nav>
</div>
<div class="right">
  <button type="button" class="round aa" id="aa-button" aria-label="Reading controls" aria-controls="panel">Aa</button>
  <div class="panel" id="panel" role="group" aria-label="Reading controls" hidden>
    <label>Font<select id="font">${Object.entries(FONT_LABELS).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
    <label id="custom-row">Font name<input type="text" id="custom-font" maxlength="60" placeholder="For example, Georgia" autocomplete="off" spellcheck="false"></label>
    ${SLIDERS.map(({ key, label }) => {
      const { min, max, step } = READING_RANGES[key];
      // An <output> can own a label too, so the label must name its slider explicitly.
      return `<div><label for="${key}">${label}</label><output id="${key}-value" for="${key}"></output><input type="range" id="${key}" min="${min}" max="${max}" step="${step}"></div>`;
    }).join('')}
    ${segmented('Theme', 'theme', THEMES)}
    ${segmented('Colour', 'color', COLOR_CHOICES)}
  </div>
</div>`;

export interface ShellDeps {
  save: (patch: SettingsPatch) => void;
  /** Shows reading values on the page before they are saved, while a slider moves. */
  preview: (reading: ReadingSettings) => void;
  refresh: () => void;
}

/** The Calmuse controls around the reading page: menu, refresh and the Aa panel. */
export class Shell {
  private host: HTMLElement | null = null;
  private root: ShadowRoot | null = null;
  private readonly deps: ShellDeps;
  private readonly doc: Document;

  constructor(deps: ShellDeps, doc: Document = document) {
    this.deps = deps;
    this.doc = doc;
  }

  /** Call when settings or the route change. Mounts, updates or removes the controls. */
  update(settings: Settings, url: URL, visible: boolean): void {
    if (!visible) {
      this.host?.remove();
      return;
    }
    if (!this.host) this.build();
    // Facebook replaces <body> content but never <html>; re-attach in case something removed the host.
    if (!this.host!.isConnected) this.doc.documentElement.append(this.host!);
    const { hide } = settings;
    this.host!.toggleAttribute('data-below-controls', !hide.appMenu || !hide.notifications || !hide.accountMenu);
    const current = chronologicalFilter(url);
    for (const link of this.root!.querySelectorAll('nav a')) {
      if (current && link.getAttribute('href') === feedPath(current)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    this.writeForm(settings);
  }

  private get<T extends HTMLElement>(id: string): T {
    return this.root!.getElementById(id) as T;
  }

  private build(): void {
    this.host = this.doc.createElement('div');
    this.host.id = SHELL_ID;
    this.root = this.host.attachShadow({ mode: 'open' });
    const style = this.doc.createElement('style');
    style.textContent = shellCss;
    this.root.innerHTML = TEMPLATE;
    this.root.prepend(style);

    this.disclosure('menu-button', 'menu', (this.doc.defaultView?.innerWidth ?? 0) > WIDE_ENOUGH_FOR_MENU);
    this.disclosure('aa-button', 'panel', false);
    this.get('refresh').addEventListener('click', () => this.deps.refresh());
    this.get('menu').addEventListener('click', (event) => this.followInPage(event));
    this.get('panel').addEventListener('input', () => this.onInput());
    this.get('panel').addEventListener('change', (event) => this.onChange(event.target as HTMLInputElement));
  }

  private disclosure(buttonId: string, targetId: string, open: boolean): void {
    const button = this.get(buttonId);
    const target = this.get(targetId);
    const show = (on: boolean) => {
      target.hidden = !on;
      button.setAttribute('aria-expanded', String(on));
    };
    show(open);
    button.addEventListener('click', () => show(target.hidden !== false));
    target.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      show(false);
      button.focus();
    });
  }

  /** A plain click on a feed uses Facebook's own (hidden) link, which switches feeds without a page load. */
  private followInPage(event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a');
    const filter = link && new URL(link.href, this.doc.baseURI).searchParams.get('filter');
    if (!filter) return;
    const own = [...this.doc.querySelectorAll<HTMLAnchorElement>(FEEDS_LINK)].find((a) => new URL(a.href, this.doc.baseURI).searchParams.get('filter') === filter);
    if (!own) return;
    event.preventDefault();
    own.click();
  }

  private readForm(): ReadingSettings {
    const number = (id: string) => Number(this.get<HTMLInputElement>(id).value);
    return {
      font: this.get<HTMLSelectElement>('font').value as ReadingFont,
      customFont: cleanFontName(this.get<HTMLInputElement>('custom-font').value),
      size: number('size'),
      lineHeight: number('lineHeight'),
      width: number('width'),
    };
  }

  private writeForm({ reading, theme, color }: Settings): void {
    this.get<HTMLSelectElement>('font').value = reading.font;
    const custom = this.get<HTMLInputElement>('custom-font');
    // Never rewrite the field under the user's cursor.
    if (this.root!.activeElement !== custom) custom.value = reading.customFont;
    for (const { key } of SLIDERS) this.get<HTMLInputElement>(key).value = String(reading[key]);
    for (const radio of this.root!.querySelectorAll<HTMLInputElement>('input[name="theme"]')) radio.checked = radio.value === theme;
    for (const radio of this.root!.querySelectorAll<HTMLInputElement>('input[name="color"]')) radio.checked = radio.value === color;
    this.syncLabels(reading);
  }

  private syncLabels(reading: ReadingSettings): void {
    this.get('custom-row').hidden = reading.font !== 'custom';
    for (const { key, digits } of SLIDERS) this.get<HTMLOutputElement>(`${key}-value`).textContent = reading[key].toFixed(digits);
  }

  private onInput(): void {
    const reading = this.readForm();
    this.syncLabels(reading);
    this.deps.preview(reading);
  }

  private onChange(control: HTMLInputElement): void {
    if (control.name === 'theme') this.deps.save({ theme: control.value as Theme });
    else if (control.name === 'color') this.deps.save({ color: control.value as Color });
    else this.deps.save({ reading: this.readForm() });
  }
}

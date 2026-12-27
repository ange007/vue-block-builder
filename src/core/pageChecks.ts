// Page checks ("guard rails"): the defects a page can have that the author cannot see on the canvas - a second
// `h1`, a skipped heading level, a picture without alternative text, a link with no text or no safe address, a
// required field left empty, text that does not stand out from its background.
//
// A pure function of the saved schema: no Vue, no DOM, so the editor lists the findings in its "Page checks"
// modal and a host's publish step can run the very same function on the schema it is about to store.
// docs/page-builder/host-api.md describes the use; the tests hold it to the rules below.

import { safeUrl } from './sanitize';
import { getContrastRatio } from '../utils/colorContrast';
import { headingSize, headingTag } from '../utils/headingTag';
import { GLOBAL_SECTION, globalRefOf } from '../utils/globalSections';
import { resolveBrandRoles, roleOfReference, type BrandRole } from '../utils/brandRoles';

/** `error` is something a page should not be published with; `warning` and `info` are advice. */
export type PageCheckSeverity = 'error' | 'warning' | 'info';

export type PageCheckCode =
  | 'heading-multiple-h1'
  | 'heading-missing-h1'
  | 'heading-skipped-level'
  | 'image-missing-alt'
  | 'link-empty-text'
  | 'link-empty-url'
  | 'link-unsafe-url'
  | 'required-empty'
  | 'contrast-low'
  | 'global-section-skipped';

export interface PageCheckIssue {
  /** What is wrong. Stable: hosts match on it, the editor translates it. */
  code: PageCheckCode;
  severity: PageCheckSeverity;
  /** The node the finding is about (null when the node has no `id` yet, or for a page-wide finding with no sections). */
  elementId: string | null;
  /** The top-level node (section) that holds it; the node itself when it is one. */
  sectionId: string | null;
  /** The label of that section: its layers-panel name, else its identifier. */
  sectionName: string;
  /** English text, for logs and hosts that show it as it is. */
  message: string;
  /** What the message was built from (`level`, `previous`, `field`, `ratio`, ...), for a translated text. */
  params: Record<string, string | number>;
}

export interface CheckPageOptions {
  /**
   * The page's brand colours (`settings.brand.colors`): `var(--pb-brand-color-N)` in a colour field is read as the
   * N-th of them. Without them such a colour is unknown and its contrast is not checked.
   */
  brandColors?: readonly string[];
  /**
   * The page's colour roles as resolved (`resolveBrandRoles(palette)` of the active profile): a colour that is a role
   * reference (`var(--pb-role-surface)`, `var(--pb-color-primary)`) is read as the value the role has. Without it a
   * role is read as the library's default for it.
   */
  brandRoles?: Readonly<Partial<Record<BrandRole, string>>>;
  /** The page languages. A text that must be filled is then missing when ANY of them is empty; omitted: when all are. */
  languages?: readonly string[];
}

interface PageNode {
  identifier?: unknown;
  id?: unknown;
  data?: { main?: Record<string, unknown>; additional?: Record<string, unknown> } & Record<string, unknown>;
  meta?: { name?: unknown };
  items?: unknown;
}

/** The main-data keys that must hold something, per node type (the `required` rule of their edit forms). */
const REQUIRED_MAIN_FIELDS: Record<string, string[]> = {
  image: ['src'],
  video: ['url'],
  header: ['text'],
  'step-item': ['title'],
  'feature-row': ['title'],
  'blog-post': ['title'],
  'testimonial-item': ['quote', 'author'],
  'icon-card': ['title'],
  'timeline-item': ['title'],
  'team-member': ['name'],
  'faq-item': ['question', 'answer'],
  'slide-item': ['image']
};

const WCAG_AA_TEXT = 4.5;
const WCAG_AA_LARGE_TEXT = 3;
const BRAND_VAR = /^var\(\s*--pb-brand-color-(\d+)\s*(?:,[^)]*)?\)$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The values of a text that is one string or one string per language. */
function textValues(value: unknown, languages?: readonly string[]): string[] {
  if (typeof value === 'string') {
    return [value];
  }

  if (isRecord(value)) {
    return (languages?.length ? languages : Object.keys(value)).map(lang => {
      const v = value[lang];

      return typeof v === 'string' ? v : '';
    });
  }

  return [];
}

const stripTags = (html: string): string =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();

/** True when the field holds something: a non-blank string, or per language, at least one (every one with `languages`). */
function isFilled(value: unknown, languages?: readonly string[]): boolean {
  if (typeof value === 'number') {
    return true;
  }

  const values = textValues(value, languages);

  if (!values.length) {
    return false;
  }

  const filled = values.map(v => stripTags(v) !== '' || /<img\b/i.test(v));

  return languages?.length ? filled.every(Boolean) : filled.some(Boolean);
}

/** What a colour is looked up in: the page's positional brand colours and its resolved colour roles. */
interface ColourContext {
  brandColors: readonly string[];
  brandRoles?: Readonly<Partial<Record<BrandRole, string>>>;
}

/** A colour as `#rrggbb`/`rgb()` text when it is a literal or one of the brand colours; null when it cannot be known. */
function knownColor(value: unknown, colours: ColourContext): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const v = value.trim();
  const brand = v.match(BRAND_VAR);

  if (brand) {
    return knownColor(colours.brandColors[Number(brand[1]) - 1], { brandColors: [] });
  }

  const role = roleOfReference(v);

  if (role) {
    return (colours.brandRoles?.[role] ?? resolveBrandRoles(null)[role]) || null;
  }

  return /^(#[0-9a-f]{3}|#[0-9a-f]{6}|rgba?\()/i.test(v) ? v : null;
}

type Surface = string | null;

interface Context {
  issues: PageCheckIssue[];
  brandColors: readonly string[];
  brandRoles?: Readonly<Partial<Record<BrandRole, string>>>;
  languages?: readonly string[];
  h1Count: number;
  lastLevel: number | null;
}

type Params = Record<string, string | number>;

/** One node as the rules read it, with the way to report a finding about it. */
interface NodeView {
  identifier: string;
  main: Record<string, unknown>;
  style: Record<string, unknown>;
  ctx: Context;
  add: (code: PageCheckCode, severity: PageCheckSeverity, message: string, params?: Params) => void;
}

const asRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});
const nodeId = (node: PageNode): string | null => (typeof node.id === 'string' ? node.id : null);
const sectionLabel = (node: PageNode): string =>
  typeof node.meta?.name === 'string' && node.meta.name ? node.meta.name : String(node.identifier ?? '');

function checkHeading(view: NodeView): void {
  const { main, ctx, add } = view;
  const tag = headingTag(headingSize(main.size), main.tag);

  if (tag === 'p') {
    return;
  }

  const level = Number(tag.slice(1));

  if (level === 1 && ++ctx.h1Count > 1) {
    add('heading-multiple-h1', 'warning', 'The page has more than one h1.', { level });
  }

  if (ctx.lastLevel !== null && level > ctx.lastLevel + 1) {
    add('heading-skipped-level', 'warning', `The heading level jumps from h${ctx.lastLevel} to h${level}.`, {
      level,
      previous: ctx.lastLevel
    });
  }

  ctx.lastLevel = level;
}

function checkUrl(view: NodeView, url: unknown): void {
  const value = (textValues(url)[0] ?? '').trim();

  if (value === '') {
    view.add('link-empty-url', 'warning', 'The link has no address.');

    return;
  }

  // `page:<slug>` is the host's own address scheme, resolved by its `resolveUrl` hook.
  if (!/^page:/i.test(value) && safeUrl(value) === undefined) {
    view.add('link-unsafe-url', 'error', 'The link address is not safe and will not be drawn.', { url: value });
  }
}

function checkAnchor(view: NodeView, attributes: string, content: string): void {
  const named =
    stripTags(content) !== '' || /<img\b/i.test(content) || /\baria-label\s*=\s*["'][^"']+["']/i.test(attributes);

  if (!named) {
    view.add('link-empty-text', 'warning', 'A link in the text has no text.');
  }

  // No `href` is a placeholder anchor; an empty or unsafe one is a defect.
  const href = attributes.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);

  if (href) {
    checkUrl(view, href[1] ?? href[2] ?? '');
  }
}

/** The rules of the one element type each, in one place. */
function checkContent(view: NodeView): void {
  const { identifier, main, ctx, add } = view;

  if (identifier === 'header') {
    checkHeading(view);
  }

  if (identifier === 'image' && isFilled(main.src) && main.decorative !== true && !isFilled(main.alt, ctx.languages)) {
    add('image-missing-alt', 'warning', 'The image has no alternative text and is not marked decorative.');
  }

  if (identifier === 'button') {
    if (!isFilled(main.text, ctx.languages)) {
      add('link-empty-text', 'warning', 'The button has no text.');
    }

    checkUrl(view, main.url);
  }

  if (identifier === 'text') {
    for (const html of textValues(main.text)) {
      for (const anchor of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
        checkAnchor(view, anchor[1], anchor[2]);
      }
    }
  }

  for (const key of REQUIRED_MAIN_FIELDS[identifier] ?? []) {
    if (!isFilled(main[key], ctx.languages)) {
      add('required-empty', 'warning', `The required field "${key}" is empty.`, { field: key, identifier });
    }
  }
}

/** The background a node paints (or leaves to its ancestor's): null when it is not known. */
function surfaceOf(view: NodeView, inherited: Surface): Surface {
  const { style, ctx } = view;
  const set = !!style['bg-gradient'] || (style['bg-color'] != null && style['bg-color'] !== '');

  // A gradient, or a colour that cannot be read, makes the background unknown.
  if (set) {
    return style['bg-gradient'] ? null : knownColor(style['bg-color'], ctx);
  }

  return inherited;
}

/** The text colour the author set: the element's own field wins over the style tab's, as in the renderer. */
function textColorOf(view: NodeView): string | null {
  const { identifier, main, style, ctx } = view;
  const sources: unknown[] = [];

  if (identifier === 'header' && main['text-variant'] === 'custom') {
    sources.push(main.color);
  }

  if (identifier === 'button') {
    sources.push(main['text-color']);
  }

  sources.push(style['text-color']);

  return sources.map(v => knownColor(v, ctx)).find(Boolean) ?? null;
}

function checkContrast(view: NodeView, surface: Surface): void {
  const { identifier, main, ctx, add } = view;
  const fg = textColorOf(view);
  // A button paints its own fill, which then is its background.
  const behind = (identifier === 'button' ? knownColor(main['bg-color'], ctx) : null) ?? surface;

  if (!fg || !behind) {
    return;
  }

  const ratio = getContrastRatio(fg, behind);
  const needed = identifier === 'header' && headingSize(main.size) <= 3 ? WCAG_AA_LARGE_TEXT : WCAG_AA_TEXT;

  if (ratio !== null && ratio < needed) {
    const shown = Math.round(ratio * 100) / 100;

    add('contrast-low', 'warning', `The text contrast is ${shown}:1, below the ${needed}:1 that WCAG AA asks for.`, {
      ratio: shown,
      needed
    });
  }
}

function walk(node: PageNode, ctx: Context, section: { id: string | null; name: string }, inherited: Surface): void {
  const view: NodeView = {
    identifier: String(node.identifier ?? ''),
    main: asRecord(node.data?.main),
    style: asRecord(asRecord(node.data?.additional).style),
    ctx,
    add: (code, severity, message, params = {}) => {
      ctx.issues.push({
        code,
        severity,
        elementId: nodeId(node),
        sectionId: section.id,
        sectionName: section.name,
        message,
        params
      });
    }
  };
  const surface = surfaceOf(view, inherited);

  checkContent(view);
  checkContrast(view, surface);

  for (const child of Array.isArray(node.items) ? (node.items as unknown[]) : []) {
    if (isRecord(child)) {
      walk(child as PageNode, ctx, section, surface);
    }
  }
}

/** A reference to a global section is skipped, with a note saying so: its nodes are not part of this page. */
function noteGlobal(section: PageNode, ctx: Context): void {
  const ref = globalRefOf(section) ?? '';

  ctx.issues.push({
    code: 'global-section-skipped',
    severity: 'info',
    elementId: nodeId(section),
    sectionId: nodeId(section),
    sectionName: sectionLabel(section),
    message: `The content of the global section "${ref}" is not checked here.`,
    params: { ref }
  });
}

/**
 * Checks a saved page (the array of its top-level nodes, as `save` hands it over) and lists what is wrong with it.
 * Pure and synchronous; the order of the list follows the page. An empty list means no finding.
 */
export function checkPage(schema: unknown, options: CheckPageOptions = {}): PageCheckIssue[] {
  const sections = (Array.isArray(schema) ? schema : []).filter(isRecord) as PageNode[];
  const ctx: Context = {
    issues: [],
    brandColors: options.brandColors ?? [],
    brandRoles: options.brandRoles,
    languages: options.languages,
    h1Count: 0,
    lastLevel: null
  };

  let referencesGlobal = false;

  for (const section of sections) {
    if (section.identifier === GLOBAL_SECTION) {
      // The content of a global is the host's: it is not walked here (it may hold the h1 too).
      referencesGlobal = true;
      noteGlobal(section, ctx);
      continue;
    }

    walk(section, ctx, { id: nodeId(section), name: sectionLabel(section) }, null);
  }

  if (sections.length > 0 && ctx.h1Count === 0 && !referencesGlobal) {
    const first = sections[0];

    ctx.issues.push({
      code: 'heading-missing-h1',
      severity: 'info',
      elementId: nodeId(first),
      sectionId: nodeId(first),
      sectionName: sectionLabel(first),
      message: 'The page has no h1.',
      params: {}
    });
  }

  return ctx.issues;
}

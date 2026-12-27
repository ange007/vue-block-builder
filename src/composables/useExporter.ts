import type { BrandKit } from '../store/usePageBuilderStore';
import { brandRoleCssVars } from '../utils/brandRoles';

/**
 * Result returned by `useExporter().export()`.
 *
 * `html` and `css` may be empty strings when called outside the browser
 * (SSR / unit tests) or when the editor canvas is not yet mounted.
 */
export interface ExportResult {
  schema: string;
  html: string;
  css: string;
}

const EDITOR_ONLY_SELECTORS = [
  '.pb-section-divider',
  '.pb-element-tools',
  '.pb-empty-canvas',
  '.pb-select-box',
  '.pb-element-context-menu',
  '.pb-history-popover',
  '.sortable-ghost',
  '[data-pb-editor-only]'
];

const STRIP_CLASSES = new Set([
  'pb-base-element',
  'pb-section-row',
  'pb-sections-list',
  'pb-move-element',
  'pb-selected',
  'hover',
  'pb-shell',
  'pb-editor',
  'pb-editor-main',
  'pb-canvas-frame'
]);

const STRIP_ATTR_PREFIXES = ['data-v-', 'draggable'];

function cleanElement(el: Element): void {
  // Strip Vue scoped-style data-v-* attrs and editor-only attributes
  const attrs = Array.from(el.attributes);

  for (const attr of attrs) {
    if (STRIP_ATTR_PREFIXES.some(p => attr.name.startsWith(p))) {
      el.removeAttribute(attr.name);
    }
  }

  // Strip editor-only classes; preserve render classes
  if (el.classList && el.classList.length > 0) {
    const toRemove: string[] = [];

    el.classList.forEach(cls => {
      if (STRIP_CLASSES.has(cls)) {
        toRemove.push(cls);
      }
    });

    for (const cls of toRemove) {
      el.classList.remove(cls);
    }

    if (el.classList.length === 0) {
      el.removeAttribute('class');
    }
  }

  for (const child of Array.from(el.children)) {
    cleanElement(child);
  }
}

function pretty(html: string): string {
  // Lightweight pretty-printer: split tags on newlines and indent.
  // Sufficient for read-only inspection — not a full HTML formatter.
  const tokens = html.replace(/></g, '>\n<').split('\n');

  let depth = 0;
  const out: string[] = [];

  for (const raw of tokens) {
    const line = raw.trim();

    if (!line) {
      continue;
    }

    const isClose = line.startsWith('</');
    const isSelfClose = line.endsWith('/>') || /<(br|hr|img|input|meta|link)\b/i.test(line);
    const isOpenAndClose = /^<([a-z][\w-]*)[^>]*>.*<\/\1>$/i.test(line);

    if (isClose) {
      depth = Math.max(0, depth - 1);
    }

    out.push('  '.repeat(depth) + line);

    if (!isClose && !isSelfClose && !isOpenAndClose && line.startsWith('<')) {
      depth++;
    }
  }

  return out.join('\n');
}

function buildBrandCss(brand: BrandKit | null): string {
  if (!brand) {
    return '';
  }

  const lines: string[] = [':root {'];
  const colors = (brand.colors || []).filter((c: string) => !!c);

  colors.forEach((c, i) => lines.push(`  --pb-brand-color-${i + 1}: ${c};`));

  if (brand.fonts?.heading) {
    lines.push(`  --pb-brand-font-heading: ${brand.fonts.heading};`);
  }

  if (brand.fonts?.body) {
    lines.push(`  --pb-brand-font-body: ${brand.fonts.body};`);
  }

  if (brand.radius) {
    const radiusMap: Record<string, string> = { none: '0', sm: '4px', md: '8px', lg: '16px' };

    lines.push(`  --pb-brand-radius: ${radiusMap[brand.radius] ?? '8px'};`);
  }

  Object.entries(brandRoleCssVars(brand)).forEach(([name, value]) => lines.push(`  ${name}: ${value};`));

  lines.push('}');

  return lines.join('\n');
}

export interface UseExporterOptions {
  /** Page builder canvas root selector. Defaults to '.pb-editor'. */
  canvasSelector?: string;
}

/**
 * Schema -> HTML / CSS exporter. `schema` comes from getStructure(); `html` clones the live `.pb-editor` DOM, strips
 * editor chrome and scoped-style attrs and pretty-prints; `css` is brand-kit CSS vars only (adapter/render CSS
 * ships with the host stylesheet).
 */
export function useExporter(opts: UseExporterOptions = {}) {
  const canvasSelector = opts.canvasSelector ?? '.pb-editor';

  function exportPage(getStructure: () => any[], brand: BrandKit | null): ExportResult {
    const schemaArr = getStructure() ?? [];
    const schema = JSON.stringify(schemaArr, null, 2);

    let html = '';

    if (typeof document !== 'undefined') {
      const root = document.querySelector(canvasSelector);

      if (root) {
        const clone = root.cloneNode(true) as Element;

        for (const sel of EDITOR_ONLY_SELECTORS) {
          clone.querySelectorAll(sel).forEach(node => node.remove());
        }

        cleanElement(clone);
        html = pretty(clone.outerHTML);
      }
    }

    const css = buildBrandCss(brand);

    return { schema, html, css };
  }

  return { exportPage };
}

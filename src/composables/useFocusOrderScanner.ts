/**
 * Walks the rendered canvas DOM looking for tab-order issues:
 *  - Visual order (top-to-bottom, left-to-right) ≠ DOM tab order
 *  - Positive `tabindex` (anti-pattern per WCAG 2.4.3)
 *  - Focusable elements with `display:none` or `visibility:hidden` in tab order
 *
 * Mirrors `useContrastScanner` shape so the report modal pattern stays consistent.
 */

export type FocusOrderIssueType = 'visual-order-mismatch' | 'positive-tabindex' | 'hidden-but-focusable';

export interface FocusOrderIssue {
  /** Truncated text or accessible name (max 80 chars) for display in report. */
  text: string;
  /** CSS selector path to the offending node (for click-to-scroll UX). */
  selector: string;
  /** Tag + role descriptor, e.g. 'a [href]', 'button', 'input[type=text]'. */
  descriptor: string;
  /** Issue type — see FocusOrderIssueType. */
  issue: FocusOrderIssueType;
  /** Position of the element in DOM tab order (1-indexed). */
  domIndex: number;
  /** Position of the element in geometric/visual order (1-indexed). */
  visualIndex: number;
  /** Raw `tabindex` attribute value if set. */
  tabindex: string | null;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable=""]',
  '[contenteditable="true"]'
].join(',');

const MAX_TEXT_LEN = 80;

function isVisible(el: HTMLElement): boolean {
  const cs = window.getComputedStyle(el);

  if (cs.display === 'none' || cs.visibility === 'hidden') {
    return false;
  }

  if (parseFloat(cs.opacity) === 0) {
    return false;
  }

  // Walk ancestors for display:none — handles cases where element itself
  // looks visible but parent collapses it. Skip rect check (unreliable in
  // jsdom; real-browser display:none is already caught above).
  let cur: HTMLElement | null = el.parentElement;

  while (cur) {
    const pcs = window.getComputedStyle(cur);

    if (pcs.display === 'none') {
      return false;
    }

    cur = cur.parentElement;
  }

  return true;
}

function describe(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const type = el.getAttribute('type');
  const role = el.getAttribute('role');

  if (tag === 'input' && type) {
    return `input[type=${type}]`;
  }

  if (role) {
    return `${tag}[role=${role}]`;
  }

  return tag;
}

function accessibleName(el: HTMLElement): string {
  const aria = el.getAttribute('aria-label');

  if (aria) {
    return aria;
  }

  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();

  if (text) {
    return text;
  }

  const placeholder = el.getAttribute('placeholder');

  if (placeholder) {
    return `(placeholder) ${placeholder}`;
  }

  const name = el.getAttribute('name');

  if (name) {
    return `(name) ${name}`;
  }

  return '(no label)';
}

function buildSelector(el: Element): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  let depth = 0;

  while (cur && depth < 4) {
    let part = cur.tagName.toLowerCase();

    if (cur.id) {
      parts.unshift(`#${cur.id}`);
      break;
    }

    if (cur.classList.length > 0) {
      const cls = Array.from(cur.classList).slice(0, 2).join('.');

      part += `.${cls}`;
    }

    parts.unshift(part);
    cur = cur.parentElement;
    depth++;
  }

  return parts.join(' > ');
}

export interface ScanOptions {
  /** Root selector for the audit area. Defaults to the editor canvas. */
  rootSelector?: string;
}

export function useFocusOrderScanner(opts: ScanOptions = {}) {
  const rootSelector = opts.rootSelector ?? '.pb-editor';

  function scan(): FocusOrderIssue[] {
    if (typeof document === 'undefined') {
      return [];
    }

    const root = document.querySelector(rootSelector);

    if (!root) {
      return [];
    }

    const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      el => !el.hasAttribute('disabled')
    );

    const issues: FocusOrderIssue[] = [];

    // Positive tabindex check; record visible candidates with their geometry
    const visibleCandidates: Array<{ el: HTMLElement; rect: DOMRect; domIndex: number; tabindex: string | null }> = [];

    candidates.forEach((el, i) => {
      const tabindexAttr = el.getAttribute('tabindex');
      const tabindex = tabindexAttr != null ? Number(tabindexAttr) : null;

      if (!isVisible(el)) {
        if (tabindex != null && tabindex >= 0) {
          issues.push({
            text: accessibleName(el).slice(0, MAX_TEXT_LEN),
            selector: buildSelector(el),
            descriptor: describe(el),
            issue: 'hidden-but-focusable',
            domIndex: i + 1,
            visualIndex: -1,
            tabindex: tabindexAttr
          });
        }

        return;
      }

      if (tabindex != null && tabindex > 0) {
        issues.push({
          text: accessibleName(el).slice(0, MAX_TEXT_LEN),
          selector: buildSelector(el),
          descriptor: describe(el),
          issue: 'positive-tabindex',
          domIndex: i + 1,
          visualIndex: -1,
          tabindex: tabindexAttr
        });
      }

      visibleCandidates.push({
        el,
        rect: el.getBoundingClientRect(),
        domIndex: i + 1,
        tabindex: tabindexAttr
      });
    });

    // Geometric order: top-to-bottom, then left-to-right
    const visualSorted = [...visibleCandidates].sort((a, b) => {
      // Group by row (within 8px vertical tolerance)
      const rowDiff = a.rect.top - b.rect.top;

      if (Math.abs(rowDiff) > 8) {
        return rowDiff;
      }

      return a.rect.left - b.rect.left;
    });

    const visualIndex = new Map<HTMLElement, number>();

    visualSorted.forEach((entry, i) => visualIndex.set(entry.el, i + 1));

    // Flag visual vs DOM order mismatches, only when the difference is > 1 (small in-row reorderings are usually intentional).
    for (const entry of visibleCandidates) {
      const v = visualIndex.get(entry.el)!;
      const d = entry.domIndex;

      if (Math.abs(v - d) > 1) {
        issues.push({
          text: accessibleName(entry.el).slice(0, MAX_TEXT_LEN),
          selector: buildSelector(entry.el),
          descriptor: describe(entry.el),
          issue: 'visual-order-mismatch',
          domIndex: d,
          visualIndex: v,
          tabindex: entry.tabindex
        });
      }
    }

    return issues;
  }

  return { scan };
}

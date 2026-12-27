import { getContrastRatio, checkWCAG, suggestAccessibleColor, type WCAGLevel } from '../utils/colorContrast';

export interface ContrastIssue {
  /** Truncated text content (max 80 chars) for display in the report. */
  text: string;
  fg: string;
  bg: string;
  ratio: number;
  level: WCAGLevel;
  /** CSS selector path that uniquely identifies the offending node, used for "scroll to" UX. */
  selector: string;
  /** PB element id (uuid) owning this text node — the nearest ancestor with
   *  an `id`, which every rendered element sets. Lets the report apply a
   *  quick-fix to the right element's data. Null if none found. */
  elementId: string | null;
  /** A recommended accessible foreground `#rrggbb` (meets AA 4.5:1 against
   *  the measured bg, minimally changed from the current fg), or null when
   *  the pair is already accessible / uncomputable. Drives the quick-fix. */
  suggestion: string | null;
}

const MAX_TEXT_LEN = 80;
const MIN_TEXT_LEN = 2;

function isVisibleTextNode(node: Element): boolean {
  if (!(node instanceof HTMLElement)) {
    return false;
  }

  // Skip nodes whose direct text content is just whitespace — only flag
  // elements that actually paint visible characters.
  const direct = Array.from(node.childNodes)
    .filter(n => n.nodeType === Node.TEXT_NODE)
    .map(n => n.textContent ?? '')
    .join('')
    .trim();

  if (direct.length < MIN_TEXT_LEN) {
    return false;
  }

  const cs = window.getComputedStyle(node);

  if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) {
    return false;
  }

  return true;
}

function effectiveBackground(start: HTMLElement): string | null {
  let cur: HTMLElement | null = start;

  while (cur) {
    const cs = window.getComputedStyle(cur);
    const bg = cs.backgroundColor;

    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
      return bg;
    }

    cur = cur.parentElement;
  }

  return null;
}

function buildSelector(el: Element): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  let depth = 0;

  while (cur && depth < 4) {
    let part = cur.tagName.toLowerCase();

    if (cur.id) {
      part = `#${cur.id}`;
      parts.unshift(part);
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
  rootSelector?: string;
  /** Levels considered "issues" — defaults to ['fail'] for body text. */
  failOn?: WCAGLevel[];
}

export function useContrastScanner(opts: ScanOptions = {}) {
  const rootSelector = opts.rootSelector ?? '.pb-editor';
  const failOn = new Set<WCAGLevel>(opts.failOn ?? ['fail', 'AA-large']);

  function scan(): ContrastIssue[] {
    if (typeof document === 'undefined') {
      return [];
    }

    const root = document.querySelector(rootSelector);

    if (!root) {
      return [];
    }

    const issues: ContrastIssue[] = [];
    const all = root.querySelectorAll('*');

    for (const node of Array.from(all)) {
      if (!isVisibleTextNode(node)) {
        continue;
      }

      const cs = window.getComputedStyle(node as HTMLElement);
      const fg = cs.color;
      const bg = effectiveBackground(node as HTMLElement);

      if (!bg) {
        continue;
      }

      const ratio = getContrastRatio(fg, bg);

      if (ratio == null) {
        continue;
      }

      const level = checkWCAG(ratio);

      if (!failOn.has(level)) {
        continue;
      }

      const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_LEN);
      const owner = (node as HTMLElement).closest('[id]');

      issues.push({
        text,
        fg,
        bg,
        ratio: Math.round(ratio * 100) / 100,
        level,
        selector: buildSelector(node),
        elementId: owner?.id ?? null,
        suggestion: suggestAccessibleColor(fg, bg, 4.5)
      });
    }

    return issues;
  }

  return { scan };
}

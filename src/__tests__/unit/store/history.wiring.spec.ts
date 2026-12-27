// Wiring spec: usePageBuilderStore.ts composes the history module (src/store/history.ts) instead of
// defining snapshot logic inline, keeping the public history action names. Source-text + runtime hybrid:
//   - source-text: the `./history` import is present and the inline action bodies are gone
//     (asserts on code-like markers, not prose, so comments cannot fool it);
//   - runtime: the store exposes every public history action/getter.

import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { readFileSync } from 'node:fs';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const STORE_SOURCE = readFileSync(new URL('../../../store/usePageBuilderStore.ts', import.meta.url), 'utf8');
const HISTORY_SOURCE = readFileSync(new URL('../../../store/history.ts', import.meta.url), 'utf8');
const HISTORY_LINES = HISTORY_SOURCE.replace(/\r\n/g, '\n').split('\n');

/**
 * Walk every top-level `function name(` / `export function name(` binding in
 * `lines` and return `[name, startLine, endLine]` (1-based, inclusive) by
 * matching braces. Used to enforce the <80-line-per-function rule.
 */
function functionSpans(lines: string[]): [string, number, number][] {
  const out: [string, number, number][] = [];
  const startRe = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z$_][\w$]*)\s*[\(<]/;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(startRe);

    if (!m) {
      continue;
    }

    out.push([m[1], i + 1, closingBrace(lines, i) + 1]);
  }

  return out;
}

function closingBrace(lines: string[], start: number): number {
  let depth = 0;
  let opened = false;

  for (let i = start; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === '{') {
        depth++;
        opened = true;
      } else if (ch === '}') {
        depth--;
        if (opened && depth === 0) {
          return i;
        }
      }
    }
  }

  return lines.length - 1;
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('wiring: usePageBuilderStore composes src/store/history.ts', () => {
  test('imports the history module', () => {
    // the store spreads historyActions (src/store/historyActions.ts), which imports ./history
    expect(STORE_SOURCE).toMatch(/from ['"]\.\/historyActions['"]/);
    expect(readFileSync(new URL('../../../store/historyActions.ts', import.meta.url), 'utf8')).toMatch(
      /from ['"]\.\/history['"]/
    );
  });

  test('no longer defines the moved inline history snapshot logic', () => {
    // commitHistory snapshot + drop-redo-line block
    expect(STORE_SOURCE).not.toMatch(
      /const current = JSON\.parse\(JSON\.stringify\(this\.builderRef\.toArray\(\)\)\);/
    );
    expect(STORE_SOURCE).not.toMatch(
      /const kept = this\.history\.entries\.slice\(0, this\.history\.currentIndex \+ 1\);/
    );
    // undo / redo index moves
    expect(STORE_SOURCE).not.toMatch(
      /this\.history = \{ \.\.\.this\.history, currentIndex: this\.history\.currentIndex - 1 \};/
    );
    expect(STORE_SOURCE).not.toMatch(
      /this\.history = \{ \.\.\.this\.history, currentIndex: this\.history\.currentIndex \+ 1 \};/
    );
  });

  test('keeps the public history action names on the store instance', () => {
    const store = usePageBuilderStore();

    expect(typeof store.initHistory).toBe('function');
    expect(typeof store.commitHistory).toBe('function');
    expect(typeof store.undo).toBe('function');
    expect(typeof store.redo).toBe('function');
    expect(typeof store.jumpToHistory).toBe('function');
    expect(typeof store.restoreFullHistory).toBe('function');
    expect(typeof store.pruneOnSave).toBe('function');
  });

  test('keeps the history getters', () => {
    const store = usePageBuilderStore();

    expect(typeof store.canUndo).toBe('boolean');
    expect(typeof store.canRedo).toBe('boolean');
  });
});

describe('src/store/history.ts size limits', () => {
  test('is under 500 lines total', () => {
    expect(HISTORY_LINES.length).toBeLessThan(500);
  });

  test('every function span is under 80 lines', () => {
    const spans = functionSpans(HISTORY_LINES);

    expect(spans.length).toBeGreaterThan(0);

    for (const [name, start, end] of spans) {
      expect(end - start + 1).toBeLessThan(80);
    }
  });
});

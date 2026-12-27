import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  historyState,
  initHistory,
  push,
  undo,
  redo,
  clear,
  applyCurrentEntry,
  canUndo,
  canRedo,
  type HistoryBuilder
} from '../../../store/history';
import { HISTORY_SCHEMA_VERSION } from '../../../composables/useHistoryStorage';

// Contract spec: the size budget and the push/undo/redo/clear behavior of src/store/history.ts.

const SOURCE = readFileSync(new URL('../../../store/history.ts', import.meta.url), 'utf8');
const LINES = SOURCE.replace(/\r\n/g, '\n').split('\n');

/**
 * Walk every top-level `function name(` / `export function name(` binding and
 * return its [name, startLine, endLine] (1-based, inclusive) by matching
 * braces. Used to enforce the per-function 80-line span limit.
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

describe('src/store/history.ts (contract)', () => {
  test('is under 500 lines total', () => {
    expect(LINES.length).toBeLessThan(500);
  });

  test('every function span is under 80 lines', () => {
    const spans = functionSpans(LINES);

    expect(spans.length).toBeGreaterThan(0);
    for (const [name, start, end] of spans) {
      if (end - start + 1 >= 80) {
        console.log(`  span ${name}: lines ${start}-${end} (${end - start + 1})`);
      }

      expect(end - start + 1).toBeLessThan(80);
    }
  });

  test('exposes push/undo/redo/clear as top-level exports (the store imports them by name)', () => {
    expect(SOURCE).toMatch(/export\s+function\s+push\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+undo\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+redo\s*\(/);
    expect(SOURCE).toMatch(/export\s+function\s+clear\s*\(/);
  });

  test('does not leak a default export', () => {
    expect(SOURCE).not.toMatch(/export\s+default/);
  });

  test('stays Pinia-free: no defineStore and no usePageBuilderStore import (no import cycle)', () => {
    const importLines = LINES.filter(l => /^\s*(import|from)\b/.test(l)).join('\n');

    expect(SOURCE).not.toMatch(/defineStore/);
    expect(importLines).not.toMatch(/usePageBuilderStore/);
    expect(importLines).not.toMatch(/pinia/);
  });

  test('uses the shared HISTORY_SCHEMA_VERSION for every produced state', () => {
    expect(historyState().schemaVersion).toBe(HISTORY_SCHEMA_VERSION);
    expect(initHistory([], 1).schemaVersion).toBe(HISTORY_SCHEMA_VERSION);
    expect(clear(historyState()).schemaVersion).toBe(HISTORY_SCHEMA_VERSION);
  });
});

/** Minimal live-builder stand-in with the toArray/parse surface the core uses. */
function makeBuilder(initial: any = []) {
  const b: HistoryBuilder & { tree: any } = {
    tree: initial,
    toArray: () => b.tree,
    parse(schema: any) {
      b.tree = schema;
    }
  };

  return b;
}

describe('push', () => {
  test('appends a snapshot of the builder and advances currentIndex', () => {
    const b = makeBuilder([{ id: 'a' }]);
    const s1 = push(historyState(), b, 10);

    expect(s1.entries).toEqual([{ ts: 10, seq: 1, schema: [{ id: 'a' }] }]);
    expect(s1.currentIndex).toBe(0);
  });

  test('deep-clones the snapshot: mutating the live tree does not corrupt the entry', () => {
    const b = makeBuilder({ data: [1] });
    const s1 = push(historyState(), b, 1);

    b.tree.data.push(2);
    expect(s1.entries[0].schema.data).toEqual([1]);
  });

  test('a commit without a change is a no-op (returns the same state)', () => {
    const b = makeBuilder([{ id: 'a' }]);
    const s0 = initHistory(b.toArray(), 1);

    expect(push(s0, b, 2)).toBe(s0);
  });

  test('push without a builder is a no-op', () => {
    const s0 = initHistory([{ id: 'a' }], 1);

    expect(push(s0, null, 2)).toBe(s0);
  });

  test('push after undo drops the entries after the current index (the old redo line)', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);
    b.tree = [{ id: 'c' }];
    s = push(s, b, 3);
    expect(s.entries).toHaveLength(3);

    s = undo(s, b);
    b.tree = [{ id: 'b2' }];
    s = push(s, b, 4);

    expect(s.entries).toHaveLength(3);
    expect(s.entries[2].schema).toEqual([{ id: 'b2' }]);
    expect(s.currentIndex).toBe(2);
    expect(canRedo(s)).toBe(false);
  });
});

describe('undo', () => {
  test('steps currentIndex back without touching the builder or the input state', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);

    const s2 = undo(s, b);

    expect(s2).not.toBe(s);
    expect(s2.currentIndex).toBe(0);
    expect(s.currentIndex).toBe(1);
  });

  test('undo at the first entry is a no-op', () => {
    const b = makeBuilder([{ id: 'a' }]);
    const s0 = initHistory(b.toArray(), 1);

    expect(undo(s0, b)).toBe(s0);
    expect(canUndo(s0)).toBe(false);
  });

  test('undo without a builder is a no-op even though canUndo is true', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);

    expect(undo(s, null)).toBe(s);
  });

  test('undo on the empty state is a no-op', () => {
    const s0 = historyState();

    expect(undo(s0, makeBuilder())).toBe(s0);
  });
});

describe('redo', () => {
  test('steps currentIndex forward; the entry is re-applied through applyCurrentEntry', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);
    s = undo(s, b);
    applyCurrentEntry(s, b);
    expect(b.tree).toEqual([{ id: 'a' }]);

    s = redo(s, b);
    expect(s.currentIndex).toBe(1);
    applyCurrentEntry(s, b);
    expect(b.tree).toEqual([{ id: 'b' }]);
  });

  test('redo at the latest entry is a no-op', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);

    expect(redo(s, b)).toBe(s);
    expect(canRedo(s)).toBe(false);
  });

  test('redo without a builder is a no-op even though canRedo is true', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);
    s = undo(s, b);

    expect(redo(s, null)).toBe(s);
  });

  test('redo on the empty state is a no-op', () => {
    const s0 = historyState();

    expect(redo(s0, makeBuilder())).toBe(s0);
  });
});

describe('clear', () => {
  test('empties both stacks and resets the indices', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);
    b.tree = [{ id: 'c' }];
    s = push(s, b, 3);

    const c = clear(s);

    expect(c.entries).toHaveLength(0);
    expect(c.currentIndex).toBe(-1);
    expect(c.savedSeq).toBeNull();
    expect(canUndo(c)).toBe(false);
    expect(canRedo(c)).toBe(false);
  });

  test('does not mutate the input state (pure)', () => {
    const s0 = initHistory([{ id: 'a' }], 1);
    const before = JSON.parse(JSON.stringify(s0));

    clear(s0);

    expect(s0).toEqual(before);
  });

  test('clear on the empty state stays empty', () => {
    const c = clear(historyState());

    expect(c.entries).toHaveLength(0);
    expect(c.currentIndex).toBe(-1);
    expect(c.savedSeq).toBeNull();
  });
});

describe('store getter parity', () => {
  test('canUndo/canRedo match the store getters (currentIndex > 0 / < entries.length - 1)', () => {
    const b = makeBuilder([{ id: 'a' }]);
    let s = initHistory(b.toArray(), 1);

    expect(canUndo(s)).toBe(false);
    expect(canRedo(s)).toBe(false);

    b.tree = [{ id: 'b' }];
    s = push(s, b, 2);
    expect(canUndo(s)).toBe(true);
    expect(canRedo(s)).toBe(false);

    s = undo(s, b);
    expect(canUndo(s)).toBe(false);
    expect(canRedo(s)).toBe(true);
  });
});

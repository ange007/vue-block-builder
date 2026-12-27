// The history cap and the saved marker of the pure history core (src/store/history.ts).
//
// The cap lives in `push`, so memory is bounded in every session (with or without a page key).
// The saved marker is the saved entry's id (`savedSeq`), not its index: dropping the oldest
// entries shifts every index, and an index marker then points at a different entry - `isDirty`
// (and the beforeunload warning built on it) would lie after the cap-th commit.
import { describe, test, expect } from 'vitest';
import * as history from '../../../store/history';
import { HISTORY_COUNT_CAP } from '../../../composables/useHistoryStorage';

/** A builder stand-in whose tree is a counter: every `next()` is a new, different page. */
function counterBuilder() {
  let n = 0;

  return {
    toArray: () => [{ id: `v${n}` }],
    parse: (schema: any) => {
      n = Number(String(schema[0].id).slice(1));
    },
    next() {
      n += 1;
    }
  };
}

/** `count` commits of a new page each, starting from the page as loaded (v0). */
function commits(count: number, cap?: number) {
  const b = counterBuilder();
  let s = history.initHistory(b.toArray(), 0);

  for (let i = 1; i <= count; i++) {
    b.next();
    s = history.push(s, b, i, cap);
  }

  return { b, s };
}

const undoAll = (s: history.HistoryState, b: any) => {
  while (history.canUndo(s)) {
    s = history.undo(s, b);
  }

  return s;
};

describe('history cap (push)', () => {
  test('the default cap is 50 entries', () => {
    expect(HISTORY_COUNT_CAP).toBe(50);
  });

  test(`60 commits keep the newest ${HISTORY_COUNT_CAP} entries, current = the last one`, () => {
    const { s } = commits(60);

    expect(s.entries).toHaveLength(HISTORY_COUNT_CAP);
    expect(s.currentIndex).toBe(HISTORY_COUNT_CAP - 1);
    expect(s.entries[s.currentIndex].schema).toEqual([{ id: 'v60' }]);
    expect(s.entries[0].schema).toEqual([{ id: 'v11' }]);
  });

  test('the cap is configurable', () => {
    const { s } = commits(12, 5);

    expect(s.entries.map(e => e.schema[0].id)).toEqual(['v8', 'v9', 'v10', 'v11', 'v12']);
    expect(history.normalizeCap(0)).toBe(HISTORY_COUNT_CAP);
    expect(history.normalizeCap(Number.NaN)).toBe(HISTORY_COUNT_CAP);
    expect(history.normalizeCap(7.9)).toBe(7);
  });

  test('entry ids only ever grow, also after an undo drops the redo line', () => {
    const b = counterBuilder();
    let s = history.initHistory(b.toArray(), 0);

    b.next();
    s = history.push(s, b, 1);
    b.next();
    s = history.push(s, b, 2);
    const dropped = s.entries[2].seq;

    s = history.undo(s, b);
    b.next();
    b.next();
    s = history.push(s, b, 3);

    expect(s.entries.map(e => e.seq)).toEqual([1, 2, 4]);
    expect(s.entries.some(e => e.seq === dropped)).toBe(false);
  });
});

describe('saved marker by entry id (savedSeq)', () => {
  test('right after more than cap commits the page is dirty, and stays dirty all the way back', () => {
    const { s, b } = commits(HISTORY_COUNT_CAP + 5);

    expect(history.isDirty(s)).toBe(true);

    // The saved entry (the page as loaded) fell out of the window: no entry is it any more.
    const first = undoAll(s, b);

    expect(first.currentIndex).toBe(0);
    expect(history.isDirty(first)).toBe(true);
    expect(history.savedIndex(first)).toBe(-1);
  });

  test('a saved entry still in the window is found by id after trimming: undo to it is clean', () => {
    const b = counterBuilder();
    let s = history.initHistory(b.toArray(), 0);

    for (let i = 1; i <= 10; i++) {
      b.next();
      s = history.push(s, b, i);
    }

    s = history.markSaved(s, history.currentSeq(s)); // saved at v10
    expect(history.isDirty(s)).toBe(false);

    for (let i = 11; i <= 55; i++) {
      b.next();
      s = history.push(s, b, i);
    }

    // 56 entries were made, 50 kept: every index moved by 6, the marker did not.
    expect(s.entries).toHaveLength(HISTORY_COUNT_CAP);
    expect(history.isDirty(s)).toBe(true);
    expect(s.entries[history.savedIndex(s)].schema).toEqual([{ id: 'v10' }]);

    while (s.entries[s.currentIndex].schema[0].id !== 'v10') {
      s = history.undo(s, b);
    }

    expect(history.isDirty(s)).toBe(false);
    s = history.undo(s, b);
    expect(history.isDirty(s)).toBe(true);
  });

  test('a restored snapshot gets fresh ids and no saved entry (restored work is unsaved)', () => {
    const restored = history.fromSnapshot({
      schemaVersion: 1,
      currentIndex: 1,
      entries: [
        { ts: 1, schema: [{ id: 'a' }] },
        { ts: 2, seq: 99, schema: [{ id: 'b' }] }
      ]
    });

    expect(restored.entries.map(e => e.seq)).toEqual([1, 2]);
    expect(restored.savedSeq).toBeNull();
    expect(restored.nextSeq).toBe(3);
    expect(history.isDirty(restored)).toBe(true);
  });

  test('an empty history is never dirty', () => {
    expect(history.isDirty(history.historyState())).toBe(false);
  });
});

import { describe, test, expect, afterEach, vi } from 'vitest';
import { historyState, initHistory, push, type HistoryBuilder } from '../../../store/history';
import { bigPage } from '../../../perf/big-page';

// vbb-perf-history-stringify-big-pages, stage 2: one `JSON.stringify` of the whole page per
// commit. The comparison against the previous entry uses the entry's cached string, and the
// stored clone is `JSON.parse` of the same string - the page is serialised once, not twice.
//
// `bigPage(150)` is 1650 nodes; the spy counts only the whole-page serialisations:
// calls whose argument is the top-level array of 150 sections (internal node serialisations
// during a deep clone are smaller arrays or plain objects and do not count).

/** Same surface as the store's builder: the live tree behind `toArray`. */
function pageBuilder(initial: any): HistoryBuilder & { tree: any } {
  const b: HistoryBuilder & { tree: any } = {
    tree: initial,
    toArray: () => b.tree,
    parse(schema: any) {
      b.tree = schema;
    }
  };

  return b;
}

function wholePageStringifies(spy: { mock: { calls: unknown[][] } }): number {
  return spy.mock.calls.filter(c => Array.isArray(c[0]) && c[0].length === 150).length;
}

describe('commitHistory serialises the page once (stage 2)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('a commit of a changed 150-section page stringifies the page once', () => {
    const b = pageBuilder(bigPage(150));
    let s = initHistory(b.toArray(), 1);

    // The first commit fills the cache; it is not the commit under measurement.
    b.tree[0].data.main.title.en = 'Edited';
    s = push(s, b, 2);
    expect(s.entries).toHaveLength(2);

    const spy = vi.spyOn(JSON, 'stringify');

    b.tree[0].data.main.title.en = 'Edited again';
    const s2 = push(s, b, 3);

    expect(wholePageStringifies(spy)).toBeLessThanOrEqual(1);
    expect(s2.entries).toHaveLength(3);
    expect(s2.currentIndex).toBe(2);
    expect(s2.entries[2].schema[0].data.main.title.en).toBe('Edited again');
  });

  test('a commit of an unchanged page adds no history entry', () => {
    const b = pageBuilder(bigPage(150));
    const s0 = initHistory(b.toArray(), 1);
    const before = { length: s0.entries.length, index: s0.currentIndex };
    const s1 = push(s0, b, 2);

    expect(s1).toBe(s0);
    expect(s1.entries.length).toBe(before.length);
    expect(s1.currentIndex).toBe(before.index);
  });

  test('a pushed entry carries only ts, seq and schema', () => {
    const b = pageBuilder(bigPage(3));
    const s1 = push(historyState(), b, 10);

    b.tree[0].data.main.title.en = 'Edited';
    const s2 = push(s1, b, 20);
    const entry = s2.entries[s2.currentIndex];

    expect(Object.keys(entry).sort()).toEqual(['schema', 'seq', 'ts']);
    expect(entry.ts).toBe(20);
    expect(entry.seq).toBe(2);
    expect(entry.schema[0].data.main.title.en).toBe('Edited');
  });
});

// @vitest-environment jsdom
/**
 * The store's undo history is bounded in every session and its saved marker survives the bound.
 *
 * Before: the count cap was applied only by `_persistHistory`, which returns early without a
 * page key (both production hosts pass none) - every commit appended a full page clone, forever.
 * With a page key the cap applied but moved the entries under an index marker that nobody moved:
 * after the cap-th commit `isDirty` (and beforeunload) lied.
 */
import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

/** A builder whose page is a counter: `next()` makes a new, different page. */
function counterBuilder() {
  let n = 0;

  return {
    toArray: () => [{ id: `v${n}` }],
    parse: (schema: any) => {
      n = Number(String(schema[0].id).slice(1));
    },
    items: () => [],
    next() {
      n += 1;
    },
    get page() {
      return `v${n}`;
    }
  };
}

function openStore(pageUid: string | null) {
  const store = usePageBuilderStore();
  const builder = counterBuilder();

  store.bindBuilder(builder, pageUid);
  store.initHistory();

  return { store, builder };
}

function commit(store: any, builder: ReturnType<typeof counterBuilder>, times: number) {
  for (let i = 0; i < times; i++) {
    builder.next();
    store.commitHistory('structural');
  }
}

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

describe('history cap in the store', () => {
  test('without a page key, 60 commits keep 50 entries in memory', () => {
    const { store, builder } = openStore(null);

    commit(store, builder, 60);

    expect(store.history.entries.length).toBe(50);
    expect(store.history.currentIndex).toBe(49);
    expect(store.canRedo).toBe(false);
  });

  test('the cap follows the history-limit setting', () => {
    const { store, builder } = openStore(null);

    store.setHistoryLimit(5);
    commit(store, builder, 12);

    expect(store.history.entries.length).toBe(5);
    expect(store.history.entries.map((e: any) => e.schema[0].id)).toEqual(['v8', 'v9', 'v10', 'v11', 'v12']);
  });
});

describe('isDirty across the cap', () => {
  for (const pageUid of [null, 'page:7']) {
    test(`page ${pageUid ?? 'without key'}: after more than 50 commits, undo all the way is still unsaved work`, () => {
      const { store, builder } = openStore(pageUid);

      commit(store, builder, 55);
      expect(store.isDirty).toBe(true);

      while (store.canUndo) {
        store.undo();
      }

      // The oldest kept entry is v6, not the page as loaded (v0): it is NOT saved.
      expect(builder.page).toBe('v6');
      expect(store.isDirty).toBe(true);
      expect(store.lastSavedIndex).toBe(-1);
    });
  }

  test('save, then 45 more commits (56 made, 50 kept): undo back to the saved page is clean, one more step is not', () => {
    const { store, builder } = openStore('page:7');

    commit(store, builder, 10);
    store.markSaved(store.beginSave()); // v10 is saved
    commit(store, builder, 45);

    // Every index moved by 6 when the oldest entries went; the marker is the entry's id.
    expect(store.history.entries.length).toBe(50);
    expect(store.history.entries[0].schema).toEqual([{ id: 'v6' }]);
    expect(store.isDirty).toBe(true);

    while (builder.page !== 'v10' && store.canUndo) {
      store.undo();
    }

    expect(store.isDirty).toBe(false);
    expect(store.history.entries[store.lastSavedIndex].schema).toEqual([{ id: 'v10' }]);

    store.undo();
    expect(store.isDirty).toBe(true);
  });
});

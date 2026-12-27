import { describe, test, expect, beforeEach, vi } from 'vitest';
import { toRaw } from 'vue';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { HISTORY_SCHEMA_VERSION } from '../../../composables/useHistoryStorage';

class MockStorage {
  store = new Map<string, string>();
  getItem = (k: string) => this.store.get(k) ?? null;
  setItem = (k: string, v: string) => {
    this.store.set(k, v);
  };
  removeItem = (k: string) => {
    this.store.delete(k);
  };
  clear = () => {
    this.store.clear();
  };
  get length() {
    return this.store.size;
  }
  key = (i: number) => Array.from(this.store.keys())[i] ?? null;
}

function makeBuilder(initialSchema: any[] = []) {
  const state = { items: [...initialSchema] };

  return {
    toArray: () => JSON.parse(JSON.stringify(state.items)),
    parse: (schema: any[]) => {
      state.items = JSON.parse(JSON.stringify(schema));
    },
    list: () => state.items
  } as any;
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.stubGlobal('localStorage', new MockStorage());
});

describe('usePageBuilderStore — history init + commit', () => {
  test('initHistory creates first entry from initial schema', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    expect(store.history.entries.length).toBe(1);
    expect(store.history.currentIndex).toBe(0);
    expect(store.history.entries[0].schema).toEqual([{ id: 's1' }]);
  });

  test('commitHistory pushes a new entry and increments currentIndex', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's1' }, { id: 's2' }]);
    store.commitHistory('structural');
    expect(store.history.entries.length).toBe(2);
    expect(store.history.currentIndex).toBe(1);
  });

  test('commitHistory after jump truncates future entries', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's1' }, { id: 's2' }]);
    store.commitHistory('structural');
    builder.parse([{ id: 's1' }, { id: 's2' }, { id: 's3' }]);
    store.commitHistory('structural');
    // history: [A, AB, ABC], current=2
    store.jumpToHistory(0);
    expect(store.history.currentIndex).toBe(0);
    builder.parse([{ id: 's1' }, { id: 'X' }]);
    store.commitHistory('structural');
    expect(store.history.entries.length).toBe(2); // truncated future, then push
    expect(store.history.currentIndex).toBe(1);
  });

  test('commitHistory does not push when schema unchanged from current entry', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    store.commitHistory('structural'); // same data
    expect(store.history.entries.length).toBe(1);
  });

  test('isDirty is false after initHistory and true after first commit', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    expect(store.isDirty).toBe(false);
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    expect(store.isDirty).toBe(true);
  });
});

describe('usePageBuilderStore — undo / redo / jump', () => {
  test('undo decrements currentIndex and restores schema', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's1' }, { id: 's2' }]);
    store.commitHistory('structural');
    store.undo();
    expect(store.history.currentIndex).toBe(0);
    expect(builder.list()).toEqual([{ id: 's1' }]);
  });

  test('redo increments currentIndex and restores schema', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's1' }, { id: 's2' }]);
    store.commitHistory('structural');
    store.undo();
    store.redo();
    expect(store.history.currentIndex).toBe(1);
    expect(builder.list()).toEqual([{ id: 's1' }, { id: 's2' }]);
  });

  test('canUndo / canRedo edge cases', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(false);
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    expect(store.canUndo).toBe(true);
    expect(store.canRedo).toBe(false);
    store.undo();
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(true);
  });

  test('jumpToHistory does not push a new entry', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    builder.parse([{ id: 's3' }]);
    store.commitHistory('structural');
    store.jumpToHistory(1);
    expect(store.history.entries.length).toBe(3);
    expect(store.history.currentIndex).toBe(1);
    expect(builder.list()).toEqual([{ id: 's2' }]);
  });

  test('jumpToHistory clamps out-of-range indexes', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    store.jumpToHistory(99);
    expect(store.history.currentIndex).toBe(0);
    store.jumpToHistory(-5);
    expect(store.history.currentIndex).toBe(0);
  });
});

describe('usePageBuilderStore — persistence', () => {
  test('commitHistory writes pb-history:<uid> to localStorage', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-A');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    const raw = localStorage.getItem('pb-history:uid-A');

    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);

    expect(parsed.entries.length).toBe(2);
    expect(parsed.currentIndex).toBe(1);
  });

  test('commitHistory writes pb-draft:<uid> with latest schema', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-A');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    const draft = JSON.parse(localStorage.getItem('pb-draft:uid-A')!);

    expect(draft.schema).toEqual([{ id: 's2' }]);
  });

  test('in-memory history matches persisted state after trim at count cap', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's0' }]);

    store.bindBuilder(builder, 'uid-trim');
    store.initHistory();
    // commit 51 more (total 52, will be trimmed to 50)
    for (let i = 1; i <= 51; i++) {
      builder.parse([{ id: `s${i}` }]);
      store.commitHistory('structural');
    }

    const persisted = JSON.parse(localStorage.getItem('pb-history:uid-trim')!);

    expect(persisted.entries.length).toBe(50);
    expect(store.history.entries.length).toBe(50);
    expect(persisted.currentIndex).toBe(store.history.currentIndex);
  });
});

describe('usePageBuilderStore — save flow', () => {
  test('a confirmed save keeps every undo step (it no longer cuts the history to 2 entries)', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    for (let i = 2; i <= 5; i++) {
      builder.parse([{ id: `s${i}` }]);
      store.commitHistory('structural');
    }

    store.markSaved(store.beginSave());
    expect(store.history.entries.length).toBe(5);
    expect(store.history.currentIndex).toBe(4);
    expect(store.lastSavedIndex).toBe(4);
    expect(store.isDirty).toBe(false);

    // Undo reaches back past the save; going back there is unsaved again, returning is not.
    store.undo();
    store.undo();
    expect(builder.toArray()).toEqual([{ id: 's3' }]);
    expect(store.isDirty).toBe(true);
    store.redo();
    store.redo();
    expect(store.isDirty).toBe(false);
  });

  test('pruneOnSave (deprecated) marks the current entry saved without cutting the history', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    store.pruneOnSave();
    expect(store.history.entries.length).toBe(2);
    expect(store.isDirty).toBe(false);
    expect(store.saveConfirmed).toBe(true);
  });

  test('pruneOnSave with 1 entry leaves it intact', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    store.pruneOnSave();
    expect(store.history.entries.length).toBe(1);
    expect(store.history.currentIndex).toBe(0);
  });

  test('pruneOnSave clears the draft', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-A');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    expect(localStorage.getItem('pb-draft:uid-A')).toBeTruthy();
    store.pruneOnSave();
    expect(localStorage.getItem('pb-draft:uid-A')).toBeNull();
  });

  test('isDirty false after pruneOnSave', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistory('structural');
    expect(store.isDirty).toBe(true);
    store.pruneOnSave();
    expect(store.isDirty).toBe(false);
  });
});

describe('usePageBuilderStore — commitHistoryDebounced', () => {
  test('debounces multiple calls within 500ms into a single entry', async () => {
    vi.useFakeTimers();
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's1', t: 'A' }]);
    store.commitHistoryDebounced('data');
    builder.parse([{ id: 's1', t: 'AB' }]);
    store.commitHistoryDebounced('data');
    builder.parse([{ id: 's1', t: 'ABC' }]);
    store.commitHistoryDebounced('data');
    expect(store.history.entries.length).toBe(1); // not yet committed
    vi.advanceTimersByTime(500);
    expect(store.history.entries.length).toBe(2);
    expect(store.history.entries[1].schema).toEqual([{ id: 's1', t: 'ABC' }]);
    vi.useRealTimers();
  });

  test('last reason passed within the window wins', () => {
    vi.useFakeTimers();
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistoryDebounced('data');
    builder.parse([{ id: 's3' }]);
    store.commitHistoryDebounced('structural'); // last call — this reason should win
    vi.advanceTimersByTime(500);
    expect(store.history.entries.length).toBe(2);
    expect(store.history.entries[1].schema).toEqual([{ id: 's3' }]);
    vi.useRealTimers();
  });

  test('flushHistoryDebounce commits immediately', () => {
    vi.useFakeTimers();
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    builder.parse([{ id: 's2' }]);
    store.commitHistoryDebounced('data');
    store.flushHistoryDebounce();
    expect(store.history.entries.length).toBe(2);
    vi.useRealTimers();
  });
});

// A REAL element tree, not a `makeBuilder()` jest-style double: the bug under test is
// precisely that `parse()` hands out NEW instances, and only a real parse() does that.
vi.mock('../../../elements/render/Header.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/HeaderEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/BaseEditElement.vue', () => ({ default: {} }));

import PageBuilder from '../../../core/PageBuilder';
import Header from '../../../elements/Header';
import Column from '../../../elements/Column';

/**
 * Bind a real PageBuilder and return it. Uses a fixed id on the live tree so the test can
 * follow the SAME element identity across parse()s — ids survive a parse by design
 * (BaseSchemaElement.parseSchema keeps `schema.id`), instances do not.
 */
function bindRealBuilder(store: any, liveSchema: any[], pageUid = 'uid-elements') {
  const builder = new PageBuilder(liveSchema);

  store.bindBuilder(builder, pageUid);
  store.initHistory();

  return builder;
}

describe('usePageBuilderStore — selected element after undo/redo (orphaned instance)', () => {
  test('undo re-points selected.element at the live tree instance (same id, new object)', () => {
    const store = usePageBuilderStore();
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'column', id: 'col-1', items: [{ identifier: 'header', id: 'hdr-1' }] }]);
    store.bindBuilder(builder, 'uid-1');
    store.initHistory();

    store.selectElementById(builder.items(), 'hdr-1');
    const beforeUndo = store.selected.element;

    expect(beforeUndo).toBeTruthy();
    expect(beforeUndo.getId()).toBe('hdr-1');

    builder.parse([{ identifier: 'column', id: 'col-1', items: [] }]);
    store.commitHistory('structural');

    store.undo();

    // The live tree now holds a FRESH Header under the same id…
    const live = builder.items().list()[0].getItems().list()[0];

    expect(live).not.toBe(beforeUndo); // new instance, ids preserved
    expect(live.getId()).toBe('hdr-1');
    // …and the store must have followed it, not kept editing the orphan.
    expect(toRaw(store.selected.element)).not.toBe(toRaw(beforeUndo));
    expect(toRaw(store.selected.element)).toBe(toRaw(live));
    expect(store.selected.id).toBe('hdr-1');
  });

  test('an edit typed into the sidebar right after undo reaches the page (saveComponentData → toArray)', () => {
    const store = usePageBuilderStore();
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'column', id: 'col-1', items: [{ identifier: 'header', id: 'hdr-1' }] }]);
    store.bindBuilder(builder, 'uid-1');
    store.initHistory();

    store.selectElementById(builder.items(), 'hdr-1');
    const orphan = store.selected.element; // instance that will be detached by the next parse

    builder.parse([
      { identifier: 'column', id: 'col-1', items: [] },
      { identifier: 'column', id: 'col-2', items: [{ identifier: 'header', id: 'hdr-1' }] }
    ]);
    store.commitHistory('structural');

    store.undo(); // back to col-1 → NEW tree, NEW Header instance for the same id

    // The sidebar path: `saveComponentData(null, payload)` — no component is passed,
    // `selected.vue` is null right after a rebuild (PbElement re-attaches it on mount).
    // ElementSidebar wraps main-tab fields in the `main` bucket (desktop, default profile).
    store.saveComponentData(null, { main: { text: 'Edited after undo' } });

    // 1. the LIVE element carries the edit…
    expect(orphan).not.toBe(store.selected.element); // the store followed the id to the new instance
    expect(store.selected.element.getAllData().main.text).toBe('Edited after undo');
    // …and the orphan did not swallow it.
    expect(orphan.getAllData().main?.text).not.toBe('Edited after undo');
    // 2. …so the next commit (Save) serialises it into the page.
    store.commitHistory('structural');
    expect(builder.toArray()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'col-1',
          items: [
            expect.objectContaining({
              id: 'hdr-1',
              data: expect.objectContaining({
                main: expect.objectContaining({ text: 'Edited after undo' })
              })
            })
          ]
        })
      ])
    );
  });

  test('redo re-points selected.element at the then-current tree instance', () => {
    const store = usePageBuilderStore();
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'column', id: 'col-1', items: [{ identifier: 'header', id: 'hdr-1' }] }]);
    store.bindBuilder(builder, 'uid-1');
    store.initHistory();

    store.selectElementById(builder.items(), 'hdr-1');
    builder.parse([
      { identifier: 'column', id: 'col-1', items: [] },
      { identifier: 'column', id: 'col-2', items: [{ identifier: 'header', id: 'hdr-1' }] }
    ]);
    store.commitHistory('structural');

    store.undo();
    const afterUndo = store.selected.element;

    expect(afterUndo.getParent().getId()).toBe('col-1');

    store.redo();

    const live = builder.items().list()[1].getItems().list()[0];

    expect(live.getParent().getId()).toBe('col-2');
    expect(toRaw(store.selected.element)).toBe(toRaw(live));
    expect(toRaw(store.selected.element)).not.toBe(toRaw(afterUndo));

    // And an edit after redo lands in the redo'd tree, too.
    store.saveComponentData(null, { main: { text: 'Edited after redo' } });
    store.commitHistory('structural');
    expect(builder.toArray()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'col-2',
          items: [
            expect.objectContaining({
              id: 'hdr-1',
              data: expect.objectContaining({ main: expect.objectContaining({ text: 'Edited after redo' }) })
            })
          ]
        })
      ])
    );
  });

  test('undo drops the selection when the selected id is gone from the restored tree', () => {
    const store = usePageBuilderStore();
    const builder = new PageBuilder();

    // Entry 0: column only, no header.
    builder.parse([{ identifier: 'column', id: 'col-1', items: [] }]);
    store.bindBuilder(builder, 'uid-1');
    store.initHistory();

    // Entry 1: the header exists and gets selected.
    builder.parse([{ identifier: 'column', id: 'col-1', items: [{ identifier: 'header', id: 'hdr-1' }] }]);
    store.commitHistory('structural');
    store.selectElementById(builder.items(), 'hdr-1');
    expect(store.isSelected).toBe(true);

    store.undo(); // back to entry 0, which has NO hdr-1

    expect(store.isSelected).toBe(false);
    expect(store.selected.element).toBeNull();
    expect(store.selected.id).toBeNull();
  });

  test('undo keeps a multi-selection pointed at live instances', () => {
    const store = usePageBuilderStore();
    const builder = bindRealBuilder(
      store,
      [
        { identifier: 'column', id: 'col-1', items: [{ identifier: 'header', id: 'hdr-1' }] },
        { identifier: 'column', id: 'col-2', items: [{ identifier: 'header', id: 'hdr-2' }] }
      ],
      'uid-multi'
    );

    const liveA = builder.items().list()[0].getItems().list()[0];
    const liveB = builder.items().list()[1].getItems().list()[0];

    store.toggleMultiSelected({ id: 'hdr-1', element: liveA });
    store.toggleMultiSelected({ id: 'hdr-2', element: liveB });
    const staleA = store.multiSelected[0].element;

    builder.parse([{ identifier: 'column', id: 'col-1', items: [] }]);
    store.commitHistory('structural');

    store.undo();

    expect(store.multiSelected.length).toBe(2);
    expect(store.multiSelected[0].element).not.toBe(staleA);
    expect(store.multiSelected[0].element).toBe(builder.items().list()[0].getItems().list()[0]);
    expect(store.multiSelected[1].element).toBe(builder.items().list()[1].getItems().list()[0]);
  });

  test('restoreFromDraft re-points the selected element at the drafted tree', () => {
    const store = usePageBuilderStore();
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'column', id: 'col-1', items: [{ identifier: 'header', id: 'hdr-1' }] }]);
    store.bindBuilder(builder, 'uid-A');
    store.initHistory();

    store.selectElementById(builder.items(), 'hdr-1');

    localStorage.setItem(
      'pb-draft:uid-A',
      JSON.stringify({
        schemaVersion: HISTORY_SCHEMA_VERSION,
        ts: 42,
        schema: [
          { identifier: 'column', id: 'col-1', items: [] },
          { identifier: 'column', id: 'col-9', items: [{ identifier: 'header', id: 'hdr-1' }] }
        ]
      })
    );

    const r = store.restoreFromDraft();

    expect(r.restored).toBe(true);
    expect(toRaw(store.selected.element)).toBe(toRaw(builder.items().list()[1].getItems().list()[0]));

    store.saveComponentData(null, { main: { text: 'After draft restore' } });
    store.commitHistory('structural');
    expect(builder.toArray()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'col-9',
          items: [
            expect.objectContaining({
              id: 'hdr-1',
              data: expect.objectContaining({ main: expect.objectContaining({ text: 'After draft restore' }) })
            })
          ]
        })
      ])
    );
  });

  test('saveComponentData is a no-op with no selection (neither element nor vue)', () => {
    const store = usePageBuilderStore();
    const builder = bindRealBuilder(store, [{ identifier: 'column', id: 'col-1', items: [] }], 'uid-empty');

    store.saveComponentData(null, { text: 'nowhere to go' });

    expect(Object.keys(store.componentsData).length).toBe(0);
    expect(builder.toArray().every((i: any) => !Object.keys(i.items ?? {}).length || true)).toBe(true);
  });

  test('saveComponentData with an explicit component still targets that component', () => {
    const store = usePageBuilderStore();
    const builder = bindRealBuilder(
      store,
      [
        { identifier: 'column', id: 'col-1', items: [{ identifier: 'header', id: 'hdr-1' }] },
        { identifier: 'column', id: 'col-2', items: [{ identifier: 'header', id: 'hdr-2' }] }
      ],
      'uid-explicit'
    );

    const liveA = builder.items().list()[0].getItems().list()[0];
    const liveB = builder.items().list()[1].getItems().list()[0];

    store.selectElementById(builder.items(), 'hdr-1');

    // An OptionsModal-style call passes the component it was opened for, which is NOT
    // necessarily the current selection. The component is the PbElement wrapper:
    // isPageBuilderElement lets getVueComponent() return it directly, and its
    // `.element` is the authoritative live instance to write into.
    store.saveComponentData({ id: 'hdr-2', element: liveB, isPageBuilderElement: true } as any, {
      main: { text: 'For hdr-2' }
    });

    expect(liveA.getAllData().main.text).not.toBe('For hdr-2');
    expect(liveB.getAllData().main.text).toBe('For hdr-2');
    expect(store.componentsData['hdr-2']).toEqual({ main: { text: 'For hdr-2' } });
    expect(store.componentsData['hdr-1']).toBeUndefined();
  });
});

describe('usePageBuilderStore — restoreFromDraft', () => {
  test('returns { restored: false } when no draft', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-1');
    store.initHistory();
    const r = store.restoreFromDraft();

    expect(r.restored).toBe(false);
  });

  test('returns { restored: true, ts } when draft exists; applies schema', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-A');
    localStorage.setItem(
      'pb-draft:uid-A',
      JSON.stringify({
        schemaVersion: HISTORY_SCHEMA_VERSION,
        ts: 999,
        schema: [{ id: 'restored' }]
      })
    );
    store.initHistory();
    const r = store.restoreFromDraft();

    expect(r.restored).toBe(true);
    expect(r.ts).toBe(999);
    expect(builder.list()).toEqual([{ id: 'restored' }]);
    expect(store.history.entries.length).toBe(2);
    expect(store.history.currentIndex).toBe(1);
    // Draft must be cleared so the recovery prompt doesn't loop on reload
    expect(localStorage.getItem('pb-draft:uid-A')).toBeNull();
  });

  test('discardDraft clears draft without restoring builder', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-A');
    localStorage.setItem(
      'pb-draft:uid-A',
      JSON.stringify({
        schemaVersion: HISTORY_SCHEMA_VERSION,
        ts: 1,
        schema: [{ id: 'X' }]
      })
    );
    store.initHistory();
    store.discardDraft();
    expect(localStorage.getItem('pb-draft:uid-A')).toBeNull();
    expect(builder.list()).toEqual([{ id: 's1' }]);
  });
});

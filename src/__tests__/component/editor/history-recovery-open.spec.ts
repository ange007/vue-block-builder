// @vitest-environment jsdom
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { HISTORY_SCHEMA_VERSION } from '../../../composables/useHistoryStorage';
import Editor from '../../../views/Editor.vue';
import Index from '../../../Index.vue';

class MockStorage {
  store = new Map<string, string>();
  getItem = (k: string) => this.store.get(k) ?? null;
  setItem = (k: string, v: string) => {
    this.store.set(k, v);
  };
  removeItem = (k: string) => {
    this.store.delete(k);
  };
  get length() {
    return this.store.size;
  }
  key = (i: number) => Array.from(this.store.keys())[i] ?? null;
}

let mock: MockStorage;

beforeEach(() => {
  mock = new MockStorage();
  vi.stubGlobal('localStorage', mock);
  setActivePinia(createPinia());
});

const V = HISTORY_SCHEMA_VERSION;
const page = (...ids: string[]) => ids.map(id => ({ id }));
const LONG_AGO = Date.parse('2026-10-01T00:00:00Z');
const SERVER = '2026-10-23T10:00:00Z';
const AFTER_SERVER = Date.parse(SERVER) + 3_600_000;

function makeBuilder(initial: any[]) {
  const state = { items: JSON.parse(JSON.stringify(initial)) };

  return {
    toArray: () => JSON.parse(JSON.stringify(state.items)),
    parse: (schema: any[]) => {
      state.items = JSON.parse(JSON.stringify(schema));
    },
    list: () => state.items
  } as any;
}

const store = (key: string | null, loaded: any[]) => {
  const s = usePageBuilderStore();
  const builder = makeBuilder(loaded);

  s.bindBuilder(builder, key);

  return { s, builder };
};

/** Runs Editor.vue's own mount-time decision against a real store, without mounting the whole editor. */
function openEditor(s: any, serverUpdatedAt: unknown = null) {
  const ctx: any = {
    pageBuilderStore: s,
    serverUpdatedAtFn: () => serverUpdatedAt,
    recoveryModal: { visible: false, type: null, ago: '', n: 0 },
    _pendingHistory: null,
    _formatTimeAgo: () => 'a while ago'
  };

  (Editor as any).methods._initHistoryAndDraft.call(ctx);

  return ctx;
}

const storeHistory = (key: string, schemas: any[][], ts: number, currentIndex = schemas.length - 1) =>
  mock.setItem(
    `pb-history:${key}`,
    JSON.stringify({
      schemaVersion: V,
      currentIndex,
      entries: schemas.map((schema, i) => ({ ts: ts + i, schema }))
    })
  );
const storeDraft = (key: string, schema: any, ts: number) =>
  mock.setItem(`pb-draft:${key}`, JSON.stringify({ schemaVersion: V, ts, schema }));

describe('Index.vue: the history key is the host page identity, never random', () => {
  const keyOf = (pageKey: unknown) => (Index as any).computed.storageKey.call({ pageKey });

  test('same page-key, same storage key on every mount', () => {
    expect(keyOf(42)).toBe('page:42');
    expect(keyOf(42)).toBe(keyOf(42));
    expect(keyOf('42')).toBe('page:42');
    expect(keyOf('tenant-3/page-42')).toBe('page:tenant-3/page-42');
  });

  test('no page-key: no storage key (and never a generated one)', () => {
    expect(keyOf(null)).toBe('');
    expect(keyOf(undefined)).toBe('');
    expect(keyOf('')).toBe('');
    expect(keyOf(null)).toBe(keyOf(null));
  });

  test('what Index provides to the editor: the storage key and the server time', () => {
    const provided = (Index as any).provide.call({
      adapter: {},
      palette: [],
      dataSourceHeaders: {},
      dataSourceRequestFn: null,
      $t: (k: string) => k,
      storageKey: 'page:42',
      serverUpdatedAt: SERVER
    });

    expect(provided['pb-page-uid']()).toBe('page:42');
    expect(provided['pb-server-updated-at']()).toBe(SERVER);
  });

  test('the save payload no longer carries a made-up pageUid', () => {
    const emitted: any[] = [];

    (Index as any).methods.onSave.call({ $emit: (...a: any[]) => emitted.push(a) }, { schema: [] });
    expect(emitted).toEqual([['save', { schema: [] }]]);
  });
});

describe('Editor.vue on open: when the recovery modal appears', () => {
  test('a page with no host key stores nothing and shows no modal', () => {
    const { s } = store(null, page('a'));
    const ctx = openEditor(s);

    expect(ctx.recoveryModal.visible).toBe(false);
    expect(mock.store.size).toBe(0);
  });

  test('a normally saved page reopened: NO modal, and the leftovers are deleted', () => {
    const loaded = page('a', 'b');

    storeHistory('page:7', [loaded, loaded], AFTER_SERVER);
    storeDraft('page:7', loaded, AFTER_SERVER);

    const { s } = store('page:7', loaded);
    const ctx = openEditor(s, SERVER);

    expect(ctx.recoveryModal.visible).toBe(false);
    expect([...mock.store.keys()].filter(k => k.endsWith('page:7'))).toEqual([]);
  });

  test('unsaved work after a crash, host gives no server time: the choice is shown and nothing is applied', () => {
    storeHistory('page:7', [page('a'), page('a', 'b')], LONG_AGO);

    const { s, builder } = store('page:7', page('a'));
    const ctx = openEditor(s);

    expect(ctx.recoveryModal).toMatchObject({ visible: true, type: 'history', n: 2 });
    expect(builder.toArray()).toEqual(page('a')); // the loaded page is untouched until the user confirms
  });

  test('unsaved work newer than the server copy: offered', () => {
    storeHistory('page:7', [page('a'), page('a', 'b')], AFTER_SERVER);

    const { s } = store('page:7', page('a'));
    const ctx = openEditor(s, SERVER);

    expect(ctx.recoveryModal).toMatchObject({ visible: true, type: 'history' });
  });

  test('a draft older than the server copy: discarded, no modal, keys removed', () => {
    storeHistory('page:7', [page('a'), page('a', 'b')], LONG_AGO);
    storeDraft('page:7', page('a', 'b'), LONG_AGO);

    const { s } = store('page:7', page('a', 'z'));
    const ctx = openEditor(s, SERVER);

    expect(ctx.recoveryModal.visible).toBe(false);
    expect(mock.getItem('pb-history:page:7')).toBeNull();
    expect(mock.getItem('pb-draft:page:7')).toBeNull();
  });

  test('only a draft survived: it is offered as a draft', () => {
    storeDraft('page:7', page('a', 'b'), AFTER_SERVER);

    const { s } = store('page:7', page('a'));
    const ctx = openEditor(s, SERVER);

    expect(ctx.recoveryModal).toMatchObject({ visible: true, type: 'draft' });
  });

  test("opening collects the old random-uid keys and other pages' week-old leftovers", () => {
    storeHistory('3f2b8c1e-5d4a-4f6b-9c7d-1a2b3c4d5e6f', [page('x')], Date.now());
    storeHistory('page:99', [page('x')], Date.now() - 8 * 24 * 3600 * 1000);

    const { s } = store('page:7', page('a'));

    openEditor(s);

    expect([...mock.store.keys()]).toEqual([]);
  });

  test('edit, crash, reopen: the unsaved edit is offered, confirming applies it; after a save a reopen offers nothing', () => {
    // session 1: open, edit, never save
    const a = store('page:7', page('a'));

    openEditor(a.s);
    a.builder.parse(page('a', 'b'));
    a.s.commitHistory('structural');

    // session 2: same page, same key
    setActivePinia(createPinia());
    const b = store('page:7', page('a'));
    const ctxB = openEditor(b.s);

    expect(ctxB.recoveryModal).toMatchObject({ visible: true, type: 'history' });
    b.s.restoreFullHistory(ctxB._pendingHistory);
    expect(b.builder.toArray()).toEqual(page('a', 'b'));

    // the user saves what they restored
    b.s.pruneOnSave();

    // session 3: the server now has [a, b]
    setActivePinia(createPinia());
    const c = store('page:7', page('a', 'b'));
    const ctxC = openEditor(c.s);

    expect(ctxC.recoveryModal.visible).toBe(false);
  });
});

import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { decideRecovery, toMillis, CLOCK_SKEW_MS } from '../../../composables/historyRecovery';
import {
  gcHistoryStorage,
  readHistory,
  readDraft,
  HISTORY_SCHEMA_VERSION,
  HISTORY_MAX_AGE_MS,
  HISTORY_MAX_OTHER_PAGES
} from '../../../composables/useHistoryStorage';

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
const hist = (schemas: any[][], currentIndex = schemas.length - 1, ts = 1_000_000) => ({
  schemaVersion: V,
  entries: schemas.map((schema, i) => ({ ts: ts + i, schema })),
  currentIndex
});
const draft = (schema: any, ts = 1_000_000) => ({ schemaVersion: V, ts, schema });

describe('toMillis', () => {
  test('accepts a Date, an ISO string, epoch ms and epoch seconds; refuses the rest', () => {
    expect(toMillis(new Date(5000))).toBe(5000);
    expect(toMillis('2026-10-23T10:00:00.000000Z')).toBe(Date.parse('2026-10-23T10:00:00Z'));
    expect(toMillis(1_790_000_000_000)).toBe(1_790_000_000_000);
    expect(toMillis(1_790_000_000)).toBe(1_790_000_000_000);
    expect(toMillis('1790000000')).toBe(1_790_000_000_000);
    expect(toMillis(null)).toBeNull();
    expect(toMillis('')).toBeNull();
    expect(toMillis('not a date')).toBeNull();
    expect(toMillis({})).toBeNull();
  });
});

describe('decideRecovery: when is a stored snapshot offered', () => {
  const loaded = page('a', 'b');
  const edited = page('a', 'b', 'c');

  test('nothing stored: nothing offered', () => {
    expect(decideRecovery({ history: null, draft: null, current: loaded })).toEqual({ offer: null, discard: [] });
  });

  test('a normally saved page (stored copy equals the loaded one) is NOT offered and is discarded', () => {
    const d = decideRecovery({ history: hist([loaded, loaded]), draft: draft(loaded), current: loaded });

    expect(d.offer).toBeNull();
    expect(d.discard.sort()).toEqual(['draft', 'history']);
  });

  test('unsaved edits are offered when the host gives no server time (the user chooses)', () => {
    expect(decideRecovery({ history: hist([loaded, edited]), draft: draft(edited), current: loaded })).toEqual({
      offer: 'history',
      discard: []
    });
    expect(decideRecovery({ history: null, draft: draft(edited), current: loaded })).toEqual({
      offer: 'draft',
      discard: []
    });
  });

  test('a draft newer than the server copy is offered', () => {
    const server = '2026-10-23T10:00:00Z';
    const ts = Date.parse(server) + 60_000;

    expect(
      decideRecovery({ history: null, draft: draft(edited, ts), current: loaded, serverUpdatedAt: server }).offer
    ).toBe('draft');
  });

  test('a draft older than the server copy is discarded, never offered', () => {
    const server = '2026-10-23T10:00:00Z';
    const ts = Date.parse(server) - CLOCK_SKEW_MS - 60_000;
    const d = decideRecovery({
      history: hist([loaded, edited], 1, ts),
      draft: draft(edited, ts),
      current: loaded,
      serverUpdatedAt: server
    });

    expect(d.offer).toBeNull();
    expect(d.discard.sort()).toEqual(['draft', 'history']);
  });

  test('a few minutes of clock skew do not discard real work', () => {
    const server = '2026-10-23T10:00:00Z';
    const ts = Date.parse(server) - 60_000;

    expect(
      decideRecovery({ history: null, draft: draft(edited, ts), current: loaded, serverUpdatedAt: server }).offer
    ).toBe('draft');
  });

  test('an unusable server time is treated as none', () => {
    expect(
      decideRecovery({ history: null, draft: draft(edited), current: loaded, serverUpdatedAt: 'garbage' }).offer
    ).toBe('draft');
  });

  test('the history entry being shown is judged, not the newest one (undo then crash)', () => {
    // stored: [loaded, edited], the user had undone back to `loaded`
    const d = decideRecovery({ history: hist([loaded, edited], 0), draft: null, current: loaded });

    expect(d.offer).toBeNull();
    expect(d.discard).toEqual(['history']);
  });

  test('history wins over a draft when both are unsaved work', () => {
    const d = decideRecovery({ history: hist([loaded, edited]), draft: draft(edited), current: loaded });

    expect(d.offer).toBe('history');
  });
});

describe('the store keeps recovery honest', () => {
  const makeBuilder = (initial: any[]) => {
    const state = { items: JSON.parse(JSON.stringify(initial)) };

    return {
      toArray: () => JSON.parse(JSON.stringify(state.items)),
      parse: (schema: any[]) => {
        state.items = JSON.parse(JSON.stringify(schema));
      },
      list: () => state.items
    } as any;
  };

  test('no page key: undo/redo work in memory and nothing is ever stored', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder(page('a'));

    store.bindBuilder(builder, null);
    store.initHistory();
    builder.parse(page('a', 'b'));
    store.commitHistory('structural');
    store.undo();

    expect(builder.toArray()).toEqual(page('a'));
    store.redo();
    expect(builder.toArray()).toEqual(page('a', 'b'));
    expect(mock.store.size).toBe(0);
    store.pruneOnSave();
    expect(mock.store.size).toBe(0);
  });

  test('opening a page writes nothing; the first edit persists history + draft under the page key', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder(page('a'));

    store.bindBuilder(builder, 'page:7');
    store.initHistory();
    expect(mock.store.size).toBe(0);

    builder.parse(page('a', 'b'));
    store.commitHistory('structural');
    expect([...mock.store.keys()].sort()).toEqual(['pb-draft:page:7', 'pb-history:page:7']);
  });

  test('saving clears the stored copies: one history + one draft key at most, and none after a save', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder(page('a'));

    store.bindBuilder(builder, 'page:7');
    store.initHistory();
    builder.parse(page('a', 'b'));
    store.commitHistory('structural');
    store.pruneOnSave();

    expect(mock.store.size).toBe(0);
    expect(store.history.entries.length).toBe(2); // undo still has its steps in memory
    expect(store.isDirty).toBe(false);
  });

  test('crash and reopen under the same key: a NEW store finds the unsaved work and decides to offer it', () => {
    const first = usePageBuilderStore();
    const b1 = makeBuilder(page('a'));

    first.bindBuilder(b1, 'page:7');
    first.initHistory();
    b1.parse(page('a', 'b'));
    first.commitHistory('structural');
    // the tab dies here: no save. A fresh page load, a fresh pinia, the same host key.
    setActivePinia(createPinia());

    const loaded = page('a');
    const decision = decideRecovery({ history: readHistory('page:7'), draft: readDraft('page:7'), current: loaded });

    expect(decision.offer).toBe('history');
  });
});

describe('gcHistoryStorage', () => {
  const NOW = 2_000_000_000_000;
  const put = (kind: 'history' | 'draft', uid: string, ts: number) => {
    mock.setItem(
      `pb-${kind}:${uid}`,
      JSON.stringify(kind === 'history' ? hist([page('a')], 0, ts) : draft(page('a'), ts))
    );
  };

  test('removes the throwaway keys of the old per-mount random uid at once', () => {
    put('history', '3f2b8c1e-5d4a-4f6b-9c7d-1a2b3c4d5e6f', NOW);
    put('draft', '3f2b8c1e-5d4a-4f6b-9c7d-1a2b3c4d5e6f', NOW);
    put('history', 'page:7', NOW);

    expect(gcHistoryStorage('page:8', NOW)).toBe(2);
    expect([...mock.store.keys()]).toEqual(['pb-history:page:7']);
  });

  test('removes what is older than a week and what cannot be read', () => {
    put('history', 'page:old', NOW - HISTORY_MAX_AGE_MS - 1);
    put('draft', 'page:old', NOW - HISTORY_MAX_AGE_MS - 1);
    put('history', 'page:fresh', NOW - 1000);
    mock.setItem('pb-draft:page:junk', 'not json');
    mock.setItem('unrelated-key', 'keep me');

    gcHistoryStorage('page:cur', NOW);

    expect([...mock.store.keys()].sort()).toEqual(['pb-history:page:fresh', 'unrelated-key']);
  });

  test('keeps only the newest few other pages', () => {
    for (let i = 0; i < HISTORY_MAX_OTHER_PAGES + 3; i++) {
      put('history', `page:${i}`, NOW - 1000 * (i + 1));
    }

    gcHistoryStorage('page:cur', NOW);

    const left = [...mock.store.keys()].filter(k => k.startsWith('pb-history:')).sort();

    expect(left).toHaveLength(HISTORY_MAX_OTHER_PAGES);
    expect(left).toContain('pb-history:page:0');
    expect(left).not.toContain(`pb-history:page:${HISTORY_MAX_OTHER_PAGES + 2}`);
  });

  test('never touches the page being opened', () => {
    put('history', 'page:cur', NOW - HISTORY_MAX_AGE_MS * 10);
    put('draft', 'page:cur', NOW - HISTORY_MAX_AGE_MS * 10);

    expect(gcHistoryStorage('page:cur', NOW)).toBe(0);
    expect(mock.store.size).toBe(2);
  });

  test('no storage: no throw', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(gcHistoryStorage('x')).toBe(0);
  });
});

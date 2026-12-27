/**
 * The draft storage interface (src/core/draftStorage.ts) under the history functions
 * (src/composables/useHistoryStorage.ts): every read, write, delete and cleanup goes through the
 * storage it is given - a memory adapter, an async one (IndexedDB-like, with latency), a guarded one
 * that survives a full storage - and `localStorage` is not touched.
 */
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createGuardedDraftStorage,
  createLocalDraftStorage,
  createMemoryDraftStorage,
  createSerialQueue,
  isThenable,
  runMaybeAsync,
  type DraftStorage
} from '../../../core/draftStorage';
import {
  readHistory,
  writeHistory,
  clearHistory,
  readDraft,
  writeDraft,
  clearDraft,
  gcHistoryStorage,
  HISTORY_SCHEMA_VERSION,
  type HistorySnapshot
} from '../../../composables/useHistoryStorage';

const snapshot = (entries = 3, currentIndex = entries - 1): HistorySnapshot => ({
  schemaVersion: HISTORY_SCHEMA_VERSION,
  entries: Array.from({ length: entries }, (_, i) => ({ ts: 1000 + i, schema: { i } })),
  currentIndex
});

/** An async adapter: every call settles on a later tick, like IndexedDB or a request would. */
function createAsyncStorage(): DraftStorage & { map: Map<string, string>; calls: string[] } {
  const map = new Map<string, string>();
  const calls: string[] = [];
  const later = <T>(value: () => T): Promise<T> => new Promise(resolve => setTimeout(() => resolve(value()), 1));

  return {
    map,
    calls,
    get: k => {
      calls.push(`get ${k}`);

      return later(() => map.get(k) ?? null);
    },
    set: (k, v) => {
      calls.push(`set ${k}`);

      return later(() => {
        map.set(k, v);
      });
    },
    remove: k => {
      calls.push(`remove ${k}`);

      return later(() => {
        map.delete(k);
      });
    },
    keys: () => later(() => [...map.keys()])
  };
}

const quotaError = () => Object.assign(new Error('full'), { name: 'QuotaExceededError' });

let localSpy: { get: any; set: any; remove: any };

beforeEach(() => {
  // A localStorage that fails the test when it is used.
  const trap = () => {
    throw new Error('localStorage must not be touched when a draft storage is given');
  };

  localSpy = { get: vi.fn(trap), set: vi.fn(trap), remove: vi.fn(trap) };
  vi.stubGlobal('localStorage', {
    getItem: localSpy.get,
    setItem: localSpy.set,
    removeItem: localSpy.remove,
    length: 0,
    key: () => null
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the memory adapter', () => {
  test('history and draft round-trip through it, localStorage is never called', () => {
    const mem = createMemoryDraftStorage();

    expect(writeHistory('p', snapshot(), undefined, mem)).toBe(true);
    expect(readHistory('p', mem)).toEqual(snapshot());
    expect(writeDraft('p', { schemaVersion: 1, ts: 5, schema: { a: 1 } }, mem)).toBe(true);
    expect(readDraft('p', mem)).toEqual({ schemaVersion: 1, ts: 5, schema: { a: 1 } });
    expect(mem.keys!()).toEqual(['pb-history:p', 'pb-draft:p']);

    clearHistory('p', mem);
    clearDraft('p', mem);
    expect(mem.size).toBe(0);
    expect(localSpy.get).not.toHaveBeenCalled();
    expect(localSpy.set).not.toHaveBeenCalled();
    expect(localSpy.remove).not.toHaveBeenCalled();
  });

  test('a corrupt value is deleted and read as nothing', () => {
    const mem = createMemoryDraftStorage();

    mem.set('pb-history:p', 'not json');
    expect(readHistory('p', mem)).toBeNull();
    expect(mem.size).toBe(0);
  });

  test('explicit null means no storage: nothing read, nothing written', () => {
    expect(readHistory('p', null)).toBeNull();
    expect(writeHistory('p', snapshot(), undefined, null)).toBe(false);
    expect(gcHistoryStorage('p', undefined, null)).toBe(0);
  });

  test('gcHistoryStorage collects through keys(); a storage without keys() collects nothing', () => {
    const mem = createMemoryDraftStorage();
    const old = { schemaVersion: 1, ts: 1, schema: {} };

    mem.set('pb-draft:page:old', JSON.stringify(old));
    mem.set('pb-draft:page:cur', JSON.stringify(old));
    expect(gcHistoryStorage('page:cur', Date.now(), mem)).toBe(1);
    expect(mem.keys!()).toEqual(['pb-draft:page:cur']);

    const { keys: _omitted, ...noKeys } = mem;

    expect(gcHistoryStorage('x', Date.now(), noKeys as DraftStorage)).toBe(0);
  });
});

describe('an async adapter', () => {
  test('every operation returns a Promise and the data round-trips', async () => {
    const store = createAsyncStorage();
    const written = writeHistory('p', snapshot(), undefined, store);

    expect(isThenable(written)).toBe(true);
    expect(await written).toBe(true);
    expect(await readHistory('p', store)).toEqual(snapshot());
    expect(await writeDraft('p', { schemaVersion: 1, ts: 9, schema: { z: 1 } }, store)).toBe(true);
    expect((await readDraft('p', store))!.ts).toBe(9);

    await clearHistory('p', store);
    await clearDraft('p', store);
    expect(store.map.size).toBe(0);
    expect(localSpy.set).not.toHaveBeenCalled();
  });

  test('a corrupt value is deleted and read as nothing', async () => {
    const store = createAsyncStorage();

    store.map.set('pb-draft:p', '{');
    expect(await readDraft('p', store)).toBeNull();
    expect(store.map.has('pb-draft:p')).toBe(false);
  });

  test('a rejecting get reads as nothing instead of breaking the editor', async () => {
    const store = { ...createAsyncStorage(), get: () => Promise.reject(new Error('IDB closed')) };

    expect(await readHistory('p', store)).toBeNull();
  });

  test('gcHistoryStorage works through async keys() and get()', async () => {
    const store = createAsyncStorage();
    const stale = JSON.stringify({ schemaVersion: 1, ts: 1, schema: {} });

    store.map.set('pb-draft:page:stale', stale);
    store.map.set('pb-draft:page:cur', stale);
    store.map.set('not-ours', 'x');
    expect(await gcHistoryStorage('page:cur', Date.now(), store)).toBe(1);
    expect([...store.map.keys()].sort()).toEqual(['not-ours', 'pb-draft:page:cur']);
  });

  test('the serial queue keeps a slow write from landing after a newer one', async () => {
    const order: string[] = [];
    const run = createSerialQueue();
    const slow = (label: string, ms: number) => () =>
      new Promise<void>(resolve =>
        setTimeout(() => {
          order.push(label);
          resolve();
        }, ms)
      );

    run(slow('first (slow)', 30));
    await run(slow('second (fast)', 1));
    expect(order).toEqual(['first (slow)', 'second (fast)']);
  });

  test('the serial queue runs synchronous work synchronously and returns its value', () => {
    const run = createSerialQueue();

    expect(run(() => 42)).toBe(42);
  });
});

/** A storage that is full: set always throws a quota error. */
function fullStorage(): DraftStorage & { map: Map<string, string> } {
  const inner = createMemoryDraftStorage();
  const map = new Map<string, string>();

  return {
    map,
    get: k => inner.get(k),
    set: () => {
      throw quotaError();
    },
    remove: k => inner.remove(k),
    keys: () => inner.keys!()
  };
}

describe('quota errors: fall back to memory, warn once', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  test('a refused history write is kept in memory, readable, and warns exactly once', () => {
    const onFallback = vi.fn();
    const guarded = createGuardedDraftStorage(fullStorage(), { onFallback });

    expect(writeHistory('p', snapshot(4), undefined, guarded)).toBe(true);
    expect(readHistory('p', guarded)!.entries).toHaveLength(4); // whole: memory has no quota to trim for
    expect(guarded.usingMemory).toBe(true);

    expect(writeDraft('p', { schemaVersion: 1, ts: 1, schema: { a: 1 } }, guarded)).toBe(true);
    expect(readDraft('p', guarded)!.schema).toEqual({ a: 1 });
    writeHistory('p', snapshot(5), undefined, guarded);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(onFallback).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('kept in memory');
  });

  test('the half-trim retry comes first: when the smaller write fits, nothing goes to memory and nothing is warned', () => {
    const inner = createMemoryDraftStorage();
    let calls = 0;
    const flaky: DraftStorage = {
      ...inner,
      set: (k, v) => {
        if (++calls === 1) {
          throw quotaError();
        }

        return inner.set(k, v);
      }
    };
    const guarded = createGuardedDraftStorage(flaky);

    expect(writeHistory('p', snapshot(20), undefined, guarded)).toBe(true);
    expect(readHistory('p', guarded)!.entries).toHaveLength(10);
    expect(guarded.usingMemory).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  test('an unguarded storage keeps the old answer: false when the quota error persists', () => {
    expect(writeHistory('p', snapshot(20), undefined, fullStorage())).toBe(false);
  });
});

describe('quota errors: an async storage and recovery', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  test('an async storage that rejects falls back to memory too, with one warning', async () => {
    const rejecting: DraftStorage = { ...createAsyncStorage(), set: () => Promise.reject(quotaError()) };
    const guarded = createGuardedDraftStorage(rejecting);

    expect(await writeHistory('p', snapshot(4), undefined, guarded)).toBe(true);
    expect(await writeDraft('p', { schemaVersion: 1, ts: 1, schema: {} }, guarded)).toBe(true);
    expect((await readHistory('p', guarded))!.entries.length).toBeGreaterThan(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test('a storage that works again drops the memory copy of the key', () => {
    const inner = createMemoryDraftStorage();
    let full = true;
    const guarded = createGuardedDraftStorage({
      ...inner,
      set: (k, v) => {
        if (full) {
          throw quotaError();
        }

        return inner.set(k, v);
      }
    });

    writeDraft('p', { schemaVersion: 1, ts: 1, schema: { v: 'memory' } }, guarded);
    expect(readDraft('p', guarded)!.schema).toEqual({ v: 'memory' });

    full = false;
    writeDraft('p', { schemaVersion: 1, ts: 2, schema: { v: 'stored' } }, guarded);
    expect(readDraft('p', guarded)!.schema).toEqual({ v: 'stored' });
    expect(readDraft('p', inner)!.schema).toEqual({ v: 'stored' });
  });

  test('remove clears the memory copy and keys() lists both', () => {
    const guarded = createGuardedDraftStorage(fullStorage());

    writeDraft('p', { schemaVersion: 1, ts: 1, schema: {} }, guarded);
    expect(guarded.keys!()).toEqual(['pb-draft:p']);
    clearDraft('p', guarded);
    expect(readDraft('p', guarded)).toBeNull();
    expect(guarded.keys!()).toEqual([]);
  });
});

describe('the default (localStorage) adapter', () => {
  test('is looked up per call and is null when the environment has none', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(createLocalDraftStorage()).toBeNull();
  });

  test('lists keys, reads and writes through window.localStorage', () => {
    const data = new Map<string, string>();

    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
      get length() {
        return data.size;
      },
      key: (i: number) => [...data.keys()][i] ?? null
    });

    const local = createLocalDraftStorage()!;

    local.set('a', '1');
    expect(local.get('a')).toBe('1');
    expect(local.keys!()).toEqual(['a']);
    local.remove('a');
    expect(local.get('a')).toBeNull();
  });
});

describe('runMaybeAsync', () => {
  test('stays synchronous while every yielded value is plain', () => {
    expect(
      runMaybeAsync(function* () {
        const a = (yield 1) as number;
        const b = (yield 2) as number;

        return a + b;
      })
    ).toBe(3);
  });

  test('becomes a Promise at the first Promise, and a rejection is thrown into the body', async () => {
    const out = runMaybeAsync(function* () {
      try {
        yield Promise.reject(new Error('x'));
      } catch (e) {
        return (e as Error).message;
      }

      return 'unreached';
    });

    expect(isThenable(out)).toBe(true);
    expect(await out).toBe('x');
  });
});

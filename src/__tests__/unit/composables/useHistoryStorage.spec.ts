import { describe, test, expect, beforeEach, vi } from 'vitest';
import {
  readHistory,
  writeHistory,
  clearHistory,
  readDraft,
  writeDraft,
  clearDraft,
  HISTORY_SCHEMA_VERSION,
  HISTORY_COUNT_CAP,
  HISTORY_SIZE_CAP_BYTES,
  type HistorySnapshot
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
  clear = () => {
    this.store.clear();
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
});

const sampleSnapshot = (entries = 1, currentIndex = 0): HistorySnapshot => ({
  schemaVersion: HISTORY_SCHEMA_VERSION,
  entries: Array.from({ length: entries }, (_, i) => ({ ts: 1000 + i, schema: { i } })),
  currentIndex
});

describe('useHistoryStorage — read/write/clear', () => {
  test('writeHistory then readHistory round-trip', () => {
    const snap = sampleSnapshot(3, 2);

    expect(writeHistory('uid-1', snap)).toBe(true);
    expect(readHistory('uid-1')).toEqual(snap);
  });

  test('readHistory returns null for missing uid', () => {
    expect(readHistory('nonexistent')).toBeNull();
  });

  test('clearHistory removes the key', () => {
    writeHistory('uid-1', sampleSnapshot());
    clearHistory('uid-1');
    expect(readHistory('uid-1')).toBeNull();
  });

  test('readHistory returns null and deletes key on corrupt JSON', () => {
    mock.setItem('pb-history:uid-1', 'not json');
    expect(readHistory('uid-1')).toBeNull();
    expect(mock.getItem('pb-history:uid-1')).toBeNull();
  });

  test('readHistory returns null on schemaVersion mismatch', () => {
    mock.setItem('pb-history:uid-1', JSON.stringify({ schemaVersion: 999, entries: [], currentIndex: -1 }));
    expect(readHistory('uid-1')).toBeNull();
    expect(mock.getItem('pb-history:uid-1')).toBeNull();
  });
});

describe('useHistoryStorage — caps', () => {
  test('writeHistory trims oldest entries when count exceeds HISTORY_COUNT_CAP', () => {
    const snap: HistorySnapshot = {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      entries: Array.from({ length: HISTORY_COUNT_CAP + 5 }, (_, i) => ({ ts: i, schema: { i } })),
      currentIndex: HISTORY_COUNT_CAP + 4
    };

    writeHistory('uid-1', snap);
    const out = readHistory('uid-1')!;

    expect(out.entries.length).toBe(HISTORY_COUNT_CAP);
    // oldest 5 dropped → currentIndex shifts down by 5
    expect(out.currentIndex).toBe(HISTORY_COUNT_CAP - 1);
    expect(out.entries[0].ts).toBe(5);
  });

  test('writeHistory clamps currentIndex to 0 when cursor is inside dropped prefix', () => {
    const snap: HistorySnapshot = {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      entries: Array.from({ length: HISTORY_COUNT_CAP + 5 }, (_, i) => ({ ts: i, schema: { i } })),
      currentIndex: 2 // inside the dropped prefix (first 5 will be dropped)
    };

    writeHistory('uid-1', snap);
    const out = readHistory('uid-1')!;

    expect(out.entries.length).toBe(HISTORY_COUNT_CAP);
    expect(out.currentIndex).toBe(0); // clamped because original cursor was in dropped range
  });

  test('writeHistory trims oldest until JSON size <= HISTORY_SIZE_CAP_BYTES', () => {
    // build snapshot whose entries exceed size cap
    const big = 'x'.repeat(100_000); // ~100KB per entry
    const snap: HistorySnapshot = {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      entries: Array.from({ length: 30 }, (_, i) => ({ ts: i, schema: { big, i } })),
      currentIndex: 29
    };

    writeHistory('uid-1', snap);
    const out = readHistory('uid-1')!;
    const stringified = JSON.stringify(out);

    expect(stringified.length).toBeLessThanOrEqual(HISTORY_SIZE_CAP_BYTES);
    expect(out.entries.length).toBeLessThan(30);
  });
});

describe('useHistoryStorage — quota errors', () => {
  test('writeHistory half-trims and retries on QuotaExceededError', () => {
    let calls = 0;

    mock.setItem = vi.fn((k: string, v: string) => {
      calls++;
      if (calls === 1) {
        const e: any = new Error('Quota');

        e.name = 'QuotaExceededError';
        throw e;
      }

      mock.store.set(k, v);
    });
    const snap = sampleSnapshot(20, 19);
    const ok = writeHistory('uid-1', snap);

    expect(ok).toBe(true);
    const out = readHistory('uid-1')!;

    expect(out.entries.length).toBe(10); // half-trimmed
    expect(out.currentIndex).toBe(9); // Math.max(0, 19 - 10)
  });

  test('writeHistory returns false when quota error persists after retry', () => {
    mock.setItem = vi.fn(() => {
      const e: any = new Error('Quota');

      e.name = 'QuotaExceededError';
      throw e;
    });
    const snap = sampleSnapshot(20, 19);

    expect(writeHistory('uid-1', snap)).toBe(false);
  });
});

describe('useHistoryStorage — drafts', () => {
  test('writeDraft + readDraft round-trip', () => {
    const draft = { schemaVersion: HISTORY_SCHEMA_VERSION as 1, ts: 1234, schema: { foo: 'bar' } };

    expect(writeDraft('uid-1', draft)).toBe(true);
    expect(readDraft('uid-1')).toEqual(draft);
  });

  test('clearDraft removes the key', () => {
    writeDraft('uid-1', { schemaVersion: HISTORY_SCHEMA_VERSION as 1, ts: 1, schema: {} });
    clearDraft('uid-1');
    expect(readDraft('uid-1')).toBeNull();
  });
});

describe('useHistoryStorage — no localStorage available', () => {
  test('all operations no-op gracefully', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(readHistory('uid')).toBeNull();
    expect(writeHistory('uid', sampleSnapshot())).toBe(false);
    expect(readDraft('uid')).toBeNull();
    expect(writeDraft('uid', { schemaVersion: 1, ts: 0, schema: {} })).toBe(false);
    // clearHistory + clearDraft must not throw
    expect(() => clearHistory('uid')).not.toThrow();
    expect(() => clearDraft('uid')).not.toThrow();
  });
});

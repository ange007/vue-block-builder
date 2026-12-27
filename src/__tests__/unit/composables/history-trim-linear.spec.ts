import { describe, it, expect, vi } from 'vitest';
import { trimHistorySnapshot, HISTORY_SIZE_CAP_BYTES } from '../../../composables/useHistoryStorage';
import type { HistoryEntry, HistorySnapshot } from '../../../composables/useHistoryStorage';

describe('trimHistorySnapshot linear', () => {
  it('a snapshot over the size cap keeps the newest entries that fit', () => {
    // 50 entries of ~100 KB each = ~5 MB total, which is > 2 MB cap.
    // 2 MB / 100 KB = 20 entries.
    // We should keep the newest 20 entries.
    const entries: HistoryEntry[] = Array.from({ length: 50 }, (_, i) => ({
      ts: i,
      seq: i,
      schema: { data: 'a'.repeat(100 * 1024) } // ~100 KB
    }));
    const snap: HistorySnapshot = {
      schemaVersion: 1,
      entries,
      currentIndex: 49 // Points to the last entry
    };

    const trimmed = trimHistorySnapshot(snap);

    // 2 MB limit / 100 KB per entry ≈ 20 entries.
    // Let's check how many fit.
    const jsonLength = (s: HistorySnapshot) => JSON.stringify(s).length;

    expect(jsonLength(trimmed)).toBeLessThanOrEqual(HISTORY_SIZE_CAP_BYTES);

    // The newest entries are kept.
    // 49, 48, ...
    expect(trimmed.entries.length).toBeLessThan(50);
    expect(trimmed.entries[trimmed.entries.length - 1].ts).toBe(49);

    // currentIndex should still point to the last entry (which is at length - 1)
    expect(trimmed.currentIndex).toBe(trimmed.entries.length - 1);
  });

  it('trimming a big snapshot stringifies it linearly', () => {
    const entries: HistoryEntry[] = Array.from({ length: 50 }, (_, i) => ({
      ts: i,
      seq: i,
      schema: { data: 'a'.repeat(100 * 1024) } // ~100 KB
    }));
    const snap: HistorySnapshot = {
      schemaVersion: 1,
      entries,
      currentIndex: 49
    };

    const untrimmedSize = JSON.stringify(snap).length;

    const stringifySpy = vi.spyOn(JSON, 'stringify');

    const trimmed = trimHistorySnapshot(snap);

    // Sum of lengths of all strings returned by stringify during this call.
    // Note: The spy records ALL calls. We need to filter for the ones related to the trim.
    // But since trimHistorySnapshot is synchronous and doesn't call stringify internally *except* for the trim logic (if I implement it right), this should be easy.
    // Wait, the OLD implementation called stringify many times.
    // The NEW implementation should call it O(N) times where N is the number of entries.

    // Let's check how many times it was called.
    // It should be roughly equal to the number of entries (because I will precompute entry sizes).
    const calls = stringifySpy.mock.results.map(r => (r.value as string).length);
    const totalStringifiedLength = calls.reduce((a, b) => a + b, 0);

    // The old implementation would have been much higher (quadratic).
    // The requirement says: "add up to at most twice that length".
    expect(totalStringifiedLength).toBeLessThanOrEqual(2 * untrimmedSize);

    stringifySpy.mockRestore();
  });
});

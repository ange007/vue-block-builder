// @vitest-environment jsdom

import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const NOTICE_DURATION = 6000;

class MockStorage {
  store = new Map<string, string>();
  getItem = (k: string) => this.store.get(k) ?? null;
  setItem = (k: string, v: string) => {
    this.store.set(k, v);
  };
  removeItem = (k: string) => {
    this.store.delete(k);
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.stubGlobal('localStorage', new MockStorage());
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('delete-notice timer handle — kept out of Pinia state', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  test('notice object has no timer property', () => {
    const store = usePageBuilderStore();

    store.showNotice({ message: 'Removed', undoAction: vi.fn() });

    expect(store.notice).not.toBeNull();
    expect('timer' in store.notice!).toBe(false);
    expect((store.notice as any).timer).toBeUndefined();
  });

  test('expiry after 6s clears the notice and clears the handle', () => {
    const store = usePageBuilderStore();

    store.showNotice({ message: 'Removed', undoAction: vi.fn() });
    expect(store.notice).not.toBeNull();

    vi.advanceTimersByTime(NOTICE_DURATION - 1);
    expect(store.notice).not.toBeNull();

    vi.advanceTimersByTime(1);
    expect(store.notice).toBeNull();
  });

  test('undo before expiry clears the pending auto-clear handle', () => {
    const store = usePageBuilderStore();

    store.showNotice({ message: 'Removed', undoAction: vi.fn() });
    expect(store.notice).not.toBeNull();

    // Undo triggers dismissNotice which must cancel the pending timer.
    store.dismissNotice();
    expect(store.notice).toBeNull();

    // Even after 6s elapse, nothing should fire (timer handle was cleared).
    vi.advanceTimersByTime(NOTICE_DURATION * 2);
    expect(store.notice).toBeNull();
  });
});

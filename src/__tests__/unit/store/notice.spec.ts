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

function makeBuilder(initialSchema: any[] = []) {
  const items = [...initialSchema];

  return {
    // History snapshots the plain schema, so the mock must round-trip the
    // SAME identity map: parse() rebuilds wrappers that answer on the ids.
    toArray: () => items.map((d: any) => ({ ...d })),
    parse: (schema: any[]) => {
      items.length = 0;
      schema.forEach((d: any) => items.push({ ...d }));
    },
    list: () => items
  } as any;
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.stubGlobal('localStorage', new MockStorage());
});

/**
 * The notice is the whole Undo affordance: a payload, one 6s timer, and the
 * undo() handshake. These specs drive the shipped store through a mock builder
 * so a regression in the timer or in the undo wiring shows up red.
 */
describe('usePageBuilderStore — notice', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('showNotice keeps the payload verbatim', () => {
    const store = usePageBuilderStore();
    const undoAction = vi.fn();

    store.showNotice({ message: 'Removed My Hero Title', undoAction });

    // The status bar renders the separator and the Undo button itself —
    // the stored message is the bare title.
    expect(store.notice.message).toBe('Removed My Hero Title');
    expect(store.notice.undoAction).toBe(undoAction);
  });

  test('showNotice auto-dismisses after the default six seconds', () => {
    const store = usePageBuilderStore();

    store.showNotice({ message: 'Removed', undoAction: vi.fn() });
    expect(store.notice).not.toBeNull();

    vi.advanceTimersByTime(NOTICE_DURATION - 1);
    expect(store.notice).not.toBeNull();

    vi.advanceTimersByTime(1);
    expect(store.notice).toBeNull();
  });

  test('a custom duration overrides six seconds', () => {
    const store = usePageBuilderStore();

    store.showNotice({ message: 'gone soon', undoAction: vi.fn(), duration: 2500 });

    vi.advanceTimersByTime(2500);
    expect(store.notice).toBeNull();
  });

  test('replacing a notice clears the previous timer instead of firing it', () => {
    const store = usePageBuilderStore();

    store.showNotice({ message: 'first', undoAction: vi.fn() });

    vi.advanceTimersByTime(2000);

    store.showNotice({ message: 'second', undoAction: vi.fn() });

    // Six seconds have now elapsed since the FIRST notice started; if its
    // timer had not been cleared it would wipe the replacement here.
    vi.advanceTimersByTime(NOTICE_DURATION - 2000);
    expect(store.notice).not.toBeNull();
    expect(store.notice.message).toBe('second');
  });

  test('dismissNotice clears the notice and its pending timer', () => {
    const store = usePageBuilderStore();

    store.showNotice({ message: 'Removed', undoAction: vi.fn() });
    store.dismissNotice();
    expect(store.notice).toBeNull();

    vi.advanceTimersByTime(NOTICE_DURATION * 2);
    expect(store.notice).toBeNull();
  });

  test('undo() dismisses the notice so it never outlives the restore', () => {
    const store = usePageBuilderStore();
    const undoAction = vi.fn();
    const builder = makeBuilder([{ id: 's1' }]);

    store.bindBuilder(builder, 'uid-notice');
    store.initHistory();
    builder.parse([{ id: 's1' }, { id: 's2' }]);
    store.commitHistory('structural');

    store.showNotice({ message: 'Removed s2', undoAction });
    store.undo();

    expect(store.history.currentIndex).toBe(0);
    expect(builder.list()).toEqual([{ id: 's1' }]);
    expect(store.notice).toBeNull();
    expect(undoAction).not.toHaveBeenCalled();
  });

  test('undo() leaves no dangling timer that could close a later notice', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder();

    store.bindBuilder(builder, 'uid-notice');
    store.initHistory();
    builder.parse([{ id: 'a' }]);
    store.commitHistory('structural');

    store.showNotice({ message: 'first', undoAction: vi.fn() });
    store.undo();
    expect(store.notice).toBeNull();

    // A fresh notice must last the full six seconds, not be cut short by the
    // timer the dismissed notice scheduled.
    store.showNotice({ message: 'second', undoAction: vi.fn() });
    vi.advanceTimersByTime(NOTICE_DURATION - 1);
    expect(store.notice?.message).toBe('second');

    vi.advanceTimersByTime(1);
    expect(store.notice).toBeNull();
  });

  test('undo() cannot run twice for the same notice', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder();

    store.bindBuilder(builder, 'uid-notice');
    store.initHistory();
    builder.parse([{ id: 'a' }]);
    store.commitHistory('structural');

    store.showNotice({ message: 'Removed', undoAction: vi.fn() });
    store.undo();
    const restored = builder.list().map((d: any) => ({ ...d }));

    store.undo(); // must be a no-op: canUndo is false now

    expect(builder.list()).toEqual(restored);
    expect(store.canUndo).toBe(false);
    expect(store.notice).toBeNull();
  });

  test('redo() leaves the notice alone', () => {
    const store = usePageBuilderStore();
    const builder = makeBuilder();

    store.bindBuilder(builder, 'uid-notice');
    store.initHistory();
    builder.parse([{ id: 'a' }]);
    store.commitHistory('structural');

    store.showNotice({ message: 'Removed', undoAction: vi.fn() });
    store.undo();
    store.showNotice({ message: 'Restored', undoAction: vi.fn() });
    store.redo();

    expect(store.notice?.message).toBe('Restored');
  });
});

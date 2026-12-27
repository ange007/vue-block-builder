// @vitest-environment jsdom
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { createStructureEmitter } from '../../../editor/structure-emitter';

describe('createStructureEmitter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('does not emit immediately; emits once after delay with fresh toArray()', () => {
    const emit = vi.fn();
    const toArray = vi.fn(() => [{ id: 'a' }]);

    const emitter = createStructureEmitter({ emit, toArray });

    emitter.schedule();

    expect(emit).not.toHaveBeenCalled();
    expect(toArray).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);

    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith('update:structure', [{ id: 'a' }]);
    expect(toArray).toHaveBeenCalledTimes(1);
  });

  test('rapid schedule() calls collapse to one emit after the last call', () => {
    const emit = vi.fn();
    const toArray = vi.fn(() => [{ id: 'last' }]);

    const emitter = createStructureEmitter({ emit, toArray });

    emitter.schedule();
    emitter.schedule();
    emitter.schedule();

    expect(emit).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);

    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith('update:structure', [{ id: 'last' }]);
  });

  test('dispose() before timer elapses suppresses the emit even after advancing time', () => {
    const emit = vi.fn();
    const toArray = vi.fn(() => [{ id: 'a' }]);

    const emitter = createStructureEmitter({ emit, toArray });

    emitter.schedule();
    emitter.dispose();

    vi.advanceTimersByTime(300);

    expect(emit).not.toHaveBeenCalled();
    expect(toArray).not.toHaveBeenCalled();
  });
});

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

import { probeFor } from '../../../editor/insertProbes';

describe('probeFor', () => {
  const originalConsoleError = console.error;

  beforeEach(() => {
    console.error = vi.fn();
  });

  afterEach(() => {
    console.error = originalConsoleError;
  });

  test('two lookups of one class build one probe', () => {
    let calls = 0;

    class Counting {
      constructor() {
        calls += 1;
      }
    }

    const first = probeFor(Counting);
    const second = probeFor(Counting);

    expect(first).toBe(second);
    expect(calls).toBe(1);
    expect(first).toBeInstanceOf(Counting);
  });

  test('two classes get a probe each', () => {
    class One {
      kind = 'one';
    }
    class Two {
      kind = 'two';
    }

    const a = probeFor(One);
    const b = probeFor(Two);

    expect(a).not.toBe(b);
    expect(a.kind).toBe('one');
    expect(b.kind).toBe('two');
  });

  test('a class that throws gives null each time and is retried', () => {
    let calls = 0;

    class Throwing {
      constructor() {
        calls += 1;
        throw new Error('boom');
      }
    }

    expect(probeFor(Throwing)).toBeNull();
    expect(probeFor(Throwing)).toBeNull();

    expect(calls).toBe(2);
    expect(console.error).toHaveBeenCalledWith('[PB] Cannot instantiate for check:', expect.any(Error));
  });
});

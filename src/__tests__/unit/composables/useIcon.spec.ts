import { describe, test, expect, beforeEach } from 'vitest';
import { iconClass } from '../../../composables/useIcon';
import { registerAdapter, setAdapter, clearAdapterRegistry } from '../../../adapters/registry';
import type { UIAdapter } from '../../../adapters/base/UIAdapter';

function makeAdapter(iconClassFn?: (name: string) => string): UIAdapter {
  return {
    name: 'test-adapter',
    vueVersion: 2,
    components: {} as any,
    ...(iconClassFn ? { iconClass: iconClassFn } : {})
  };
}

beforeEach(() => clearAdapterRegistry());

describe('iconClass', () => {
  test('returns empty for empty/null/undefined name', () => {
    registerAdapter(makeAdapter());
    setAdapter('test-adapter');
    expect(iconClass()).toBe('');
    expect(iconClass(null)).toBe('');
    expect(iconClass('')).toBe('');
  });

  test('uses adapter iconClass when provided', () => {
    registerAdapter(makeAdapter(n => `my-icons icon-${n}`));
    setAdapter('test-adapter');
    expect(iconClass('star')).toBe('my-icons icon-star');
  });

  test('falls back to "bi bi-<name>" when adapter has no iconClass', () => {
    registerAdapter(makeAdapter());
    setAdapter('test-adapter');
    expect(iconClass('rocket')).toBe('bi bi-rocket');
  });

  test('falls back when no adapter is active', () => {
    // No adapter registered/set
    expect(iconClass('flag')).toBe('bi bi-flag');
  });
});

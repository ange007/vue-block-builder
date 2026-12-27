import { describe, test, expect, beforeEach } from 'vitest';
import { resolveThemeColor, readColor } from '../../../composables/useThemeColor';
import { registerAdapter, setAdapter, clearAdapterRegistry } from '../../../adapters/registry';
import type { UIAdapter } from '../../../adapters/base/UIAdapter';

function makeAdapter(): UIAdapter {
  return {
    name: 'test-adapter',
    vueVersion: 2,
    components: {} as any,
    getThemeColorTokens: () => [
      { name: 'primary', cssVar: '--bs-primary' },
      { name: 'secondary', cssVar: '--bs-secondary' },
      { name: 'special', probeClass: 'special-cls' } // no cssVar — fallback
    ]
  };
}

beforeEach(() => {
  clearAdapterRegistry();
  registerAdapter(makeAdapter());
  setAdapter('test-adapter');
});

describe('resolveThemeColor', () => {
  test('returns empty for null/undefined/empty', () => {
    expect(resolveThemeColor()).toBe('');
    expect(resolveThemeColor(null)).toBe('');
    expect(resolveThemeColor('')).toBe('');
    expect(resolveThemeColor('   ')).toBe('');
  });

  test('passes hex through unchanged', () => {
    expect(resolveThemeColor('#0d6efd')).toBe('#0d6efd');
    expect(resolveThemeColor('#fff')).toBe('#fff');
  });

  test('passes var()/rgb()/hsl() through unchanged', () => {
    expect(resolveThemeColor('var(--bs-primary)')).toBe('var(--bs-primary)');
    expect(resolveThemeColor('rgb(13,110,253)')).toBe('rgb(13,110,253)');
    expect(resolveThemeColor('hsl(210, 100%, 50%)')).toBe('hsl(210, 100%, 50%)');
  });

  test('resolves token name to var() when adapter has cssVar', () => {
    expect(resolveThemeColor('primary')).toBe('var(--bs-primary)');
    expect(resolveThemeColor('secondary')).toBe('var(--bs-secondary)');
  });

  test('falls back to raw token name when adapter has no cssVar for it', () => {
    expect(resolveThemeColor('special')).toBe('special');
  });

  test('returns raw value when token unknown', () => {
    expect(resolveThemeColor('unknown')).toBe('unknown');
  });
});

describe('resolveThemeColor — none/custom sentinels', () => {
  test('returns empty for "none"', () => {
    expect(resolveThemeColor('none')).toBe('');
  });

  test('returns empty for "custom" (caller reads explicit color field)', () => {
    expect(resolveThemeColor('custom')).toBe('');
  });
});

describe('readColor', () => {
  test('returns color when colorPath has value (no variant)', () => {
    const el = { getData: (k: string) => (k === 'main.color' ? '#ff0000' : undefined) };

    expect(readColor(el, 'main.color')).toBe('#ff0000');
  });

  test('uses variant when set to a theme name', () => {
    const el = { getData: (k: string) => (k === 'main.variant' ? 'primary' : undefined) };

    expect(readColor(el, 'main.color', 'main.variant')).toBe('var(--bs-primary)');
  });

  test('variant="custom" forces use of explicit colorPath', () => {
    const el = {
      getData: (k: string) => (k === 'main.variant' ? 'custom' : k === 'main.color' ? '#abcdef' : undefined)
    };

    expect(readColor(el, 'main.color', 'main.variant')).toBe('#abcdef');
  });

  test('variant="none" yields empty regardless of colorPath', () => {
    const el = { getData: (k: string) => (k === 'main.variant' ? 'none' : k === 'main.color' ? '#abcdef' : undefined) };

    expect(readColor(el, 'main.color', 'main.variant')).toBe('');
  });

  test('theme variant takes precedence over colorPath', () => {
    const el = { getData: (k: string) => (k === 'main.color' ? '#abc' : k === 'main.variant' ? 'primary' : undefined) };

    expect(readColor(el, 'main.color', 'main.variant')).toBe('var(--bs-primary)');
  });

  test('returns empty when nothing is set', () => {
    const el = { getData: () => undefined };

    expect(readColor(el, 'main.color', 'main.variant')).toBe('');
  });
});

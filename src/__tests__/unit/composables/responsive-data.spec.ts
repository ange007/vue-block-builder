import { describe, test, expect } from 'vitest';
import { resolveResponsiveData } from '../../../composables/useResponsiveData';

describe('resolveResponsiveData', () => {
  const data = {
    'font-size': 16,
    padding: '16px',
    responsive: {
      tablet: { 'font-size': 14 },
      mobile: { 'font-size': 12, padding: '8px' }
    }
  };

  test('desktop returns flat value', () => {
    expect(resolveResponsiveData(data, 'font-size', 'desktop')).toBe(16);
  });

  test('tablet falls back to desktop when not overridden', () => {
    expect(resolveResponsiveData(data, 'padding', 'tablet')).toBe('16px');
  });

  test('tablet returns override when present', () => {
    expect(resolveResponsiveData(data, 'font-size', 'tablet')).toBe(14);
  });

  test('mobile cascades mobile → tablet → desktop', () => {
    expect(resolveResponsiveData(data, 'padding', 'mobile')).toBe('8px');
    expect(resolveResponsiveData(data, 'font-size', 'mobile')).toBe(12);
  });

  test('mobile inherits tablet override when no mobile override', () => {
    const d = { 'font-size': 16, responsive: { tablet: { 'font-size': 14 } } };

    expect(resolveResponsiveData(d, 'font-size', 'mobile')).toBe(14);
  });

  test('returns undefined when key absent at all levels', () => {
    expect(resolveResponsiveData(data, 'missing', 'mobile')).toBeUndefined();
  });

  test('handles missing responsive bucket', () => {
    expect(resolveResponsiveData({ 'font-size': 16 }, 'font-size', 'mobile')).toBe(16);
  });
});

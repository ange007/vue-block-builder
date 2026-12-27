import { describe, test, expect } from 'vitest';
import { isBrowser, safeWindow, safeDocument } from '../../core/ssr';

describe('ssr', () => {
  test('isBrowser is false in node environment', () => {
    expect(isBrowser).toBe(false);
  });

  test('safeWindow is null in node environment', () => {
    expect(safeWindow).toBeNull();
  });

  test('safeDocument is null in node environment', () => {
    expect(safeDocument).toBeNull();
  });
});

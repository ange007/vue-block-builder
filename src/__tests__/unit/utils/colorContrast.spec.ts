import { describe, test, expect } from 'vitest';
import { getContrastRatio, checkWCAG } from '../../../utils/colorContrast';

describe('getContrastRatio', () => {
  test('black on white = 21', () => {
    const r = getContrastRatio('#000000', '#ffffff');

    expect(r).toBeCloseTo(21, 0);
  });

  test('white on white = 1', () => {
    const r = getContrastRatio('#ffffff', '#ffffff');

    expect(r).toBeCloseTo(1, 1);
  });

  test('accepts 3-digit hex', () => {
    const r = getContrastRatio('#000', '#fff');

    expect(r).toBeCloseTo(21, 0);
  });

  test('order independent (ratio same for fg/bg swap)', () => {
    const r1 = getContrastRatio('#3b82f6', '#ffffff');
    const r2 = getContrastRatio('#ffffff', '#3b82f6');

    expect(r1).toBeCloseTo(r2!, 5);
  });

  test('returns null for invalid color', () => {
    expect(getContrastRatio('not-a-color', '#fff')).toBeNull();
  });

  test('accepts rgb()', () => {
    const r = getContrastRatio('rgb(0, 0, 0)', 'rgb(255, 255, 255)');

    expect(r).toBeCloseTo(21, 0);
  });

  test('accepts rgba() with alpha=1', () => {
    const r = getContrastRatio('rgba(0, 0, 0, 1)', 'rgba(255, 255, 255, 1)');

    expect(r).toBeCloseTo(21, 0);
  });

  test('returns null for transparent (alpha=0)', () => {
    expect(getContrastRatio('rgba(0, 0, 0, 0)', '#fff')).toBeNull();
  });
});

describe('checkWCAG', () => {
  test('ratio >= 7 → AAA', () => {
    expect(checkWCAG(7)).toBe('AAA');
    expect(checkWCAG(21)).toBe('AAA');
  });

  test('ratio 4.5–6.99 → AA', () => {
    expect(checkWCAG(4.5)).toBe('AA');
    expect(checkWCAG(5.5)).toBe('AA');
    expect(checkWCAG(6.9)).toBe('AA');
  });

  test('ratio 3–4.49 → AA-large', () => {
    expect(checkWCAG(3)).toBe('AA-large');
    expect(checkWCAG(4.4)).toBe('AA-large');
  });

  test('ratio < 3 → fail', () => {
    expect(checkWCAG(2.9)).toBe('fail');
    expect(checkWCAG(1)).toBe('fail');
  });

  test('null ratio → fail', () => {
    expect(checkWCAG(null)).toBe('fail');
  });

  test('black on white passes AAA', () => {
    const r = getContrastRatio('#000', '#fff')!;

    expect(checkWCAG(r)).toBe('AAA');
  });

  test('mid-grey on white may fail', () => {
    const r = getContrastRatio('#aaaaaa', '#ffffff')!;

    expect(checkWCAG(r)).toBe('fail');
  });
});

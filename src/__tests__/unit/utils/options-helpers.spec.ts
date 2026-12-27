import { describe, test, expect } from 'vitest';
import {
  getGridColumnsOption,
  getGapOption,
  getContentAlignOption,
  getToggleOption,
  getSelectOption
} from '../../../schema/fieldOptions';

describe('options-helpers', () => {
  test('getGridColumnsOption returns select with given values', () => {
    const opt = getGridColumnsOption([2, 3, 4], 3) as any;

    expect(opt.type).toBe('select');
    expect(opt.key).toBe('columns');
    expect(opt.value).toBe('3');
    expect(Object.keys(opt.items)).toEqual(['2', '3', '4']);
  });

  test('getGapOption returns spin-number with default max', () => {
    const opt = getGapOption() as any;

    expect(opt.type).toBe('spin-number');
    expect(opt.key).toBe('gap');
    expect(opt.options.max).toBe(80);
    expect(opt.options.min).toBe(0);
  });

  test('getGapOption respects custom max', () => {
    const opt = getGapOption(40) as any;

    expect(opt.options.max).toBe(40);
  });

  test('getContentAlignOption returns select start/center/end', () => {
    const opt = getContentAlignOption('center') as any;

    expect(opt.type).toBe('select');
    expect(opt.key).toBe('content-align');
    expect(opt.value).toBe('center');
    expect(Object.keys(opt.items)).toEqual(['start', 'center', 'end']);
  });

  test('getToggleOption returns switch with default value', () => {
    const opt = getToggleOption('autoplay', 'Autoplay', true) as any;

    expect(opt.type).toBe('switch');
    expect(opt.key).toBe('autoplay');
    expect(opt.label).toBe('Autoplay');
    expect(opt.value).toBe(true);
  });

  test('getSelectOption returns select with given items + default', () => {
    const opt = getSelectOption('variant', 'Variant', { a: 'A', b: 'B' }, 'a') as any;

    expect(opt.type).toBe('select');
    expect(opt.value).toBe('a');
    expect(opt.items).toEqual({ a: 'A', b: 'B' });
  });
});

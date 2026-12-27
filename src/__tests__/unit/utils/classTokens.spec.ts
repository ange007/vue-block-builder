import { describe, it, expect } from 'vitest';
import { sanitizeClassTokens } from '../../../utils/classTokens';

describe('sanitizeClassTokens', () => {
  it('keeps ordinary and utility-style class names, once each', () => {
    expect(sanitizeClassTokens('  promo   md:w-1/2 p-0.5 -mt-2 promo ')).toEqual([
      'promo',
      'md:w-1/2',
      'p-0.5',
      '-mt-2'
    ]);
  });

  it('drops every token that could break out of the attribute or start a new one', () => {
    expect(sanitizeClassTokens('ok " onclick="alert(1)" <script> a;b x=y good')).toEqual(['ok', 'good']);
  });

  it('drops tokens that do not start with a letter', () => {
    expect(sanitizeClassTokens('1abc --x ok')).toEqual(['ok']);
  });

  it('returns nothing for a value that is not a string', () => {
    expect(sanitizeClassTokens(undefined)).toEqual([]);
    expect(sanitizeClassTokens({ class: 'a' })).toEqual([]);
  });
});

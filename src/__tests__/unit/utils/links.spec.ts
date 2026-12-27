import { describe, it, expect } from 'vitest';
import { fillLocale, resolveLinkUrl } from '../../../utils/links';

describe('fillLocale', () => {
  it.each([
    ['/{locale}/pricing', 'uk', '/uk/pricing'],
    ['https://example.com/{locale}/a?l={locale}', 'uk', 'https://example.com/uk/a?l=uk'],
    ['/{locale}/pricing', '', '/pricing'],
    ['/{locale}', '', '/'],
    ['/{locale}?a=1', '', '/?a=1'],
    ['/pricing', 'uk', '/pricing'],
    ['/{city}/x', 'uk', '/{city}/x']
  ])('%s with %j is %s', (url, locale, expected) => {
    expect(fillLocale(url, locale)).toBe(expected);
  });

  it('encodes the language so it cannot add a path or a host', () => {
    expect(fillLocale('/{locale}/x', 'a/../b')).toBe('/a%2F..%2Fb/x');
  });
});

describe('resolveLinkUrl', () => {
  it('sanitises last, after the host hook', () => {
    expect(resolveLinkUrl('page:x', { locale: 'uk' }, () => 'data:text/html,<script>')).toBeUndefined();
    expect(resolveLinkUrl('vbscript:x', { locale: 'uk' })).toBeUndefined();
  });

  it('is nothing for an empty address and the hook is not called', () => {
    let called = false;

    expect(
      resolveLinkUrl('  ', { locale: 'uk' }, () => {
        called = true;

        return '/x';
      })
    ).toBeUndefined();
    expect(called).toBe(false);
  });
});

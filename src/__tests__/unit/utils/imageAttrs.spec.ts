import { describe, it, expect } from 'vitest';
import { resolveImageAttrs, lacksAlt } from '../../../utils/imageAttrs';
import { headingSize, headingTag, headingLookStyle } from '../../../utils/headingTag';

const src = 'https://cdn.test/a.jpg';

describe('image size attributes', () => {
  it('a saved width and height are emitted as they are', () => {
    const a = resolveImageAttrs({ src, width: 200, height: 100, 'natural-width': 800, 'natural-height': 800 });

    expect([a.width, a.height]).toEqual([200, 100]);
    expect(a.style).toEqual({});
  });

  it('an image without any known size gets no size attributes, not the old 50 x 50', () => {
    const a = resolveImageAttrs({ src });

    expect(a.width).toBeUndefined();
    expect(a.height).toBeUndefined();
  });

  it('the natural size is the size when nothing is saved, and the image stays inside its column', () => {
    const a = resolveImageAttrs({ src, 'natural-width': 1600, 'natural-height': 900 });

    expect([a.width, a.height]).toEqual([1600, 900]);
    expect(a.style).toEqual({ 'max-width': '100%', height: 'auto' });
  });

  it('one saved side takes the other from the natural ratio', () => {
    const a = resolveImageAttrs({ src, width: 400, 'natural-width': 1600, 'natural-height': 900 });
    const b = resolveImageAttrs({ src, height: 90, 'natural-width': 1600, 'natural-height': 900 });

    expect([a.width, a.height]).toEqual([400, 225]);
    expect([b.width, b.height]).toEqual([160, 90]);
  });

  it('a per-language natural size follows the page language', () => {
    const data = {
      src: { en: 'a-en.jpg', uk: 'a-uk.jpg' },
      'natural-width': { en: 100, uk: 300 },
      'natural-height': { en: 50, uk: 100 }
    };

    expect(resolveImageAttrs(data, { locale: 'uk' }).width).toBe(300);
    expect(resolveImageAttrs(data, { locale: 'en' }).width).toBe(100);
  });
});

describe('image loading hints', () => {
  it('an image is lazy and decoded asynchronously by default', () => {
    const a = resolveImageAttrs({ src });

    expect(a.loading).toBe('lazy');
    expect(a.decoding).toBe('async');
    expect(a.fetchpriority).toBeUndefined();
  });

  it('the priority image is eager with fetchpriority high', () => {
    const a = resolveImageAttrs({ src }, { isPriority: true });

    expect(a.loading).toBe('eager');
    expect(a.fetchpriority).toBe('high');
  });

  it('a saved loading choice stands, even for the priority image', () => {
    expect(resolveImageAttrs({ src, loading: 'eager' }).loading).toBe('eager');

    const a = resolveImageAttrs({ src, loading: 'lazy' }, { isPriority: true });

    expect(a.loading).toBe('lazy');
    expect(a.fetchpriority).toBeUndefined();
  });

  it('an author can set the priority by hand', () => {
    expect(resolveImageAttrs({ src, fetchpriority: 'high' }).fetchpriority).toBe('high');
    expect(resolveImageAttrs({ src, fetchpriority: 'low' }, { isPriority: true }).fetchpriority).toBe('low');
  });
});

describe('image per-language src and alt', () => {
  const data = { src: { en: 'en.jpg', uk: 'uk.jpg' }, alt: { en: 'A cat', uk: 'Кіт' } };

  it('picks the src and the alt of the page language', () => {
    const a = resolveImageAttrs(data, { locale: 'uk', fallbackLocale: 'en' });

    expect([a.src, a.alt]).toEqual(['uk.jpg', 'Кіт']);
  });

  it('falls back to the fallback language when the page language has none', () => {
    const a = resolveImageAttrs(data, { locale: 'de', fallbackLocale: 'uk' });

    expect([a.src, a.alt]).toEqual(['uk.jpg', 'Кіт']);
  });

  it('an empty entry of a language counts as missing, so the fallback picture is shown', () => {
    const a = resolveImageAttrs({ src: { en: 'en.jpg', uk: '' } }, { locale: 'uk', fallbackLocale: 'en' });

    expect(a.src).toBe('en.jpg');
  });

  it('a plain string src and alt keep working', () => {
    const a = resolveImageAttrs({ src: 'one.jpg', alt: 'One' }, { locale: 'uk' });

    expect([a.src, a.alt]).toEqual(['one.jpg', 'One']);
  });
});

describe('image alt text', () => {
  it('an image without alt text gets an empty alt, never a missing one', () => {
    expect(resolveImageAttrs({ src }).alt).toBe('');
    expect(resolveImageAttrs({ src, decorative: true }).alt).toBe('');
  });

  it('a decorative image has an empty alt even when an alt text is saved', () => {
    expect(resolveImageAttrs({ src, alt: 'Leftover', decorative: true }).alt).toBe('');
  });

  it('flags an image with no alt text that is not decorative', () => {
    expect(lacksAlt({ src })).toBe(true);
    expect(lacksAlt({ src, alt: { en: ' ', uk: '' } })).toBe(true);
    expect(lacksAlt({ src, alt: { en: 'x' } })).toBe(false);
    expect(lacksAlt({ src, decorative: true })).toBe(false);
  });
});

describe('heading tag and size', () => {
  it('without a saved tag the tag follows the size, as it always did', () => {
    expect(headingTag(headingSize(2))).toBe('h2');
    expect(headingTag(headingSize('h5'))).toBe('h5');
    expect(headingTag(headingSize(undefined))).toBe('h3');
    expect(headingTag(headingSize(9))).toBe('h6');
  });

  it('a saved tag is used whatever the size, and an unknown tag is ignored', () => {
    expect(headingTag(1, 'p')).toBe('p');
    expect(headingTag(1, 'h2')).toBe('h2');
    expect(headingTag(2, 'script')).toBe('h2');
  });

  it('the look is only supplied when the tag no longer brings the size', () => {
    expect(headingLookStyle(2, 'h2')).toEqual({});
    expect(headingLookStyle(1, 'p')).toMatchObject({ 'font-size': '2em' });
  });
});

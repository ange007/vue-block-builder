// @vitest-environment jsdom
import { describe, test, expect } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import Hero from '../../../sections/Hero';
import { normalizeCssValue } from '../../../core/BaseElement';

describe('normalizeCssValue', () => {
  test('rgb → 6-digit hex', () => {
    expect(normalizeCssValue('background-color', 'rgb(255, 0, 0)')).toBe('#ff0000');
    expect(normalizeCssValue('color', 'rgb(0, 51, 102)')).toBe('#003366');
  });

  test('rgba zero alpha → defaultValue', () => {
    expect(normalizeCssValue('background-color', 'rgba(0, 0, 0, 0)', '#fff')).toBe('#fff');
  });

  test('rgba non-zero alpha → hex (alpha stripped)', () => {
    expect(normalizeCssValue('color', 'rgba(255, 0, 0, 0.5)')).toBe('#ff0000');
  });

  test('transparent keyword → defaultValue', () => {
    expect(normalizeCssValue('background-color', 'transparent', null)).toBeNull();
  });

  test('"Npx" → number', () => {
    expect(normalizeCssValue('padding-top', '10px')).toBe(10);
    expect(normalizeCssValue('font-size', '16px')).toBe(16);
    expect(normalizeCssValue('border-top-width', '0.5px')).toBe(0.5);
  });

  test('bare number → number', () => {
    expect(normalizeCssValue('font-weight', '400')).toBe(400);
    expect(normalizeCssValue('opacity', '0.75')).toBe(0.75);
  });

  test('keyword → as-is', () => {
    expect(normalizeCssValue('border-style', 'solid')).toBe('solid');
    expect(normalizeCssValue('width', 'auto')).toBe('auto');
  });

  test('empty / null → defaultValue', () => {
    expect(normalizeCssValue('color', '', '#000')).toBe('#000');
    expect(normalizeCssValue('color', null as any, '#000')).toBe('#000');
  });
});

describe('BaseElement edit-form CSS readback', () => {
  function withFakeView(el: any, computed: Record<string, string>) {
    setActivePinia(createPinia());
    const hero = new Hero(undefined, { data: {} });
    const fakeEl = el ?? document.createElement('div');
    // Stub getComputedStyle for this element so we don't depend on jsdom layout
    const orig = window.getComputedStyle;

    (window as any).getComputedStyle = (target: any) => {
      if (target === fakeEl) {
        return {
          getPropertyValue: (k: string) => computed[k] ?? ''
        } as any;
      }

      return orig(target);
    };

    (hero as any).view = { $el: fakeEl };

    return {
      hero,
      cleanup: () => {
        (window as any).getComputedStyle = orig;
      }
    };
  }

  function findInputDeep(inputs: any[], key: string): any | undefined {
    for (const inp of inputs ?? []) {
      if (inp?.key === key) {
        return inp;
      }

      const nested = inp?.inputs ?? inp?.items;

      if (Array.isArray(nested)) {
        const found = findInputDeep(nested, key);

        if (found) {
          return found;
        }
      }
    }

    return undefined;
  }

  function getAdditionalInputs(hero: any): any[] {
    const tabs = hero.getEditOptions()[0].items;
    const additional = tabs.find((t: any) => t.key === 'additional');

    return additional?.inputs ?? [];
  }

  test('reads computed padding into Padding section', () => {
    const { hero, cleanup } = withFakeView(null, {
      'padding-top': '10px',
      'padding-bottom': '20px',
      'padding-left': '5px',
      'padding-right': '5px'
    });

    try {
      const inputs = getAdditionalInputs(hero);
      const top = findInputDeep(inputs, 'top');

      expect(top?.value).toBe(10);
      const bottom = findInputDeep(inputs, 'bottom');

      expect(bottom?.value).toBe(20);
    } finally {
      cleanup();
    }
  });

  test('reads computed background-color as hex', () => {
    const { hero, cleanup } = withFakeView(null, {
      'background-color': 'rgb(13, 110, 253)'
    });

    try {
      const inputs = getAdditionalInputs(hero);
      const bg = findInputDeep(inputs, 'bg-color');

      expect(bg?.value).toBe('#0d6efd');
    } finally {
      cleanup();
    }
  });

  test('reads computed border-color/width/radius', () => {
    const { hero, cleanup } = withFakeView(null, {
      'border-top-color': 'rgb(0, 0, 0)',
      'border-top-width': '2px',
      'border-top-left-radius': '4px',
      'border-top-right-radius': '4px',
      'border-bottom-left-radius': '4px',
      'border-bottom-right-radius': '4px'
    });

    try {
      const inputs = getAdditionalInputs(hero);
      const border = inputs.find((i: any) => i.key === 'border');
      const color = findInputDeep(border?.inputs ?? [], 'color');

      expect(color?.value).toBe('#000000');
      const size = findInputDeep(border?.inputs ?? [], 'size');

      expect(size?.value).toBe(2);
      const tl = findInputDeep(border?.inputs ?? [], 'radius-tl');

      expect(tl?.value).toBe(4);
    } finally {
      cleanup();
    }
  });

  test('returns defaultValue when no view ($el missing)', () => {
    setActivePinia(createPinia());
    const hero = new Hero(undefined, { data: {} });
    // No view set — getValueFromCSS returns defaultValue
    const inputs = getAdditionalInputs(hero);
    const border = inputs.find((i: any) => i.key === 'border');
    // border-style has explicit defaultValue 'none' inside Border section
    const borderStyle = findInputDeep(border?.inputs ?? [], 'style');

    expect(borderStyle?.value).toBe('none');
  });
});

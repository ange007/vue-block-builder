import { describe, test, expect } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import Hero from '../../../sections/Hero';

describe('BaseElement responsive setters', () => {
  test('setResponsiveData creates bucket and writes value', () => {
    setActivePinia(createPinia());
    const h = new Hero(undefined, { data: { main: { 'font-size': 16 } } });

    h.setResponsiveData('main', 'font-size', 'tablet', 14);
    const data = h.getData('main') as any;

    expect(data['font-size']).toBe(16);
    expect(data.responsive.tablet['font-size']).toBe(14);
  });

  test('setResponsiveData preserves existing overrides', () => {
    setActivePinia(createPinia());
    const h = new Hero(undefined, {
      data: { main: { responsive: { tablet: { padding: '8px' } } } }
    });

    h.setResponsiveData('main', 'font-size', 'tablet', 14);
    const main = h.getData('main') as any;

    expect(main.responsive.tablet.padding).toBe('8px');
    expect(main.responsive.tablet['font-size']).toBe(14);
  });

  test('clearResponsiveData removes only target key', () => {
    setActivePinia(createPinia());
    const h = new Hero(undefined, {
      data: { main: { responsive: { tablet: { 'font-size': 14, padding: '8px' } } } }
    });

    h.clearResponsiveData('main', 'font-size', 'tablet');
    const main = h.getData('main') as any;

    expect(main.responsive.tablet['font-size']).toBeUndefined();
    expect(main.responsive.tablet.padding).toBe('8px');
  });

  test('hasOverridesBelow detects tablet/mobile overrides for desktop', () => {
    setActivePinia(createPinia());
    const h = new Hero(undefined, {
      data: { main: { responsive: { mobile: { 'font-size': 12 } } } }
    });

    expect(h.hasOverridesBelow('main', 'font-size', 'desktop')).toEqual(['mobile']);
    expect(h.hasOverridesBelow('main', 'padding', 'desktop')).toEqual([]);

    const h2 = new Hero(undefined, {
      data: { main: { responsive: { tablet: { 'font-size': 14 }, mobile: { 'font-size': 12 } } } }
    });

    expect(h2.hasOverridesBelow('main', 'font-size', 'desktop')).toEqual(['tablet', 'mobile']);
    expect(h2.hasOverridesBelow('main', 'font-size', 'tablet')).toEqual(['mobile']);
  });

  test('setData with sibling key preserves responsive bucket', () => {
    setActivePinia(createPinia());
    const h = new Hero(undefined, {
      data: { main: { 'font-size': 16, responsive: { tablet: { 'font-size': 14 } } } }
    });

    h.setData({ main: { padding: '20px' } });
    const main = h.getData('main') as any;

    expect(main['font-size']).toBe(16);
    expect(main.padding).toBe('20px');
    expect(main.responsive.tablet['font-size']).toBe(14);
  });
});

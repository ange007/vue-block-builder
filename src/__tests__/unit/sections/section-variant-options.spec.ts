import { describe, test, expect } from 'vitest';
import Hero from '../../../sections/Hero';
import Price from '../../../sections/Price';
import PriceCard from '../../../blocks/PriceCard';
import Statistics from '../../../sections/Statistics';
import Testimonial from '../../../sections/Testimonial';
import LogoCloud from '../../../sections/LogoCloud';
import Cta from '../../../sections/Cta';
import { parseCountUpValue } from '../../../composables/useCountUp';

describe('Hero — variant option', () => {
  test('getSectionSpecificOptions includes variant select, default split-media', () => {
    const hero = new Hero(undefined, {});
    const opts = hero['getSectionSpecificOptions']() as any[];
    const field = opts.find(o => o.key === 'variant');

    expect(field?.type).toBe('select');
    expect(field?.value).toBe('split-media');
    expect(Object.keys(field?.items ?? {})).toEqual(['split-media', 'centered', 'with-form', 'dark']);
  });

  test('getDefaultSchema seeds variant: split-media (backward-compatible default)', () => {
    const hero = new Hero(undefined, {});
    const schema = hero.getDefaultSchema() as any;

    expect(schema.data.main.variant).toBe('split-media');
  });

  test('readClasses pushes pb-hero--<variant> for every variant', () => {
    for (const v of ['split-media', 'centered', 'with-form', 'dark']) {
      const hero = new Hero(undefined, { data: { main: { variant: v } } });

      expect(hero.readClasses()).toContain(`pb-hero--${v}`);
    }
  });

  test('readClasses defaults to pb-hero--split-media (getDefaultSchema is always layered in — backward-compatible)', () => {
    const hero = new Hero(undefined, {});

    expect(hero.readClasses()).toContain('pb-hero--split-media');
  });

  test('form-submit-label option only appears for the with-form variant', () => {
    const plain = new Hero(undefined, {});
    const withForm = new Hero(undefined, { data: { main: { variant: 'with-form' } } });

    const submitLabel = (hero: Hero) =>
      (hero['getSectionSpecificOptions']() as any[]).find(o => o.key === 'form-submit-label');

    expect(submitLabel(plain)).toBeUndefined();
    expect(submitLabel(withForm)?.type).toBe('text');
  });
});

describe('Cta — variant option', () => {
  test('getSectionSpecificOptions includes variant select, default band', () => {
    const cta = new Cta(undefined, {});
    const opts = cta['getSectionSpecificOptions']() as any[];
    const field = opts.find(o => o.key === 'variant');

    expect(field?.value).toBe('band');
    expect(Object.keys(field?.items ?? {})).toEqual(['band', 'boxed', 'split-image']);
  });

  test('getChildSlots declares an optional image role (for split-image)', () => {
    const cta = new Cta(undefined, {}) as any;
    const roles = cta.getChildSlots().map((s: any) => s.role);

    expect(roles).toContain('image');
  });

  test('readClasses omits pb-cta--band (kept classless for the default look)', () => {
    const cta = new Cta(undefined, { data: { main: { variant: 'band' } } });

    expect(cta.readClasses().some((c: string) => c.startsWith('pb-cta--'))).toBe(false);
  });

  test('readClasses pushes pb-cta--boxed / pb-cta--split-image', () => {
    expect(new Cta(undefined, { data: { main: { variant: 'boxed' } } }).readClasses()).toContain('pb-cta--boxed');
    expect(new Cta(undefined, { data: { main: { variant: 'split-image' } } }).readClasses()).toContain(
      'pb-cta--split-image'
    );
  });
});

describe('Price — billing-toggle option', () => {
  test('getSectionSpecificOptions includes billing-toggle switch, default false', () => {
    const price = new Price(undefined, {});
    const field = (price['getSectionSpecificOptions']() as any[]).find(o => o.key === 'billing-toggle');

    expect(field?.type).toBe('switch');
    expect(field?.value).toBe(false);
  });

  test('getDefaultSchema seeds price-yearly on each default plan', () => {
    const price = new Price(undefined, {});
    const schema = price.getDefaultSchema() as any;

    for (const item of schema.items) {
      expect(item.data.main['price-yearly']).toMatch(/\d/);
    }
  });

  test('PriceCard offers a popular switch, off in the default schema', () => {
    const card = new PriceCard(undefined, {});
    const status = (card.getEditOptionsMainTab() as any[])[0].inputs.find((g: any) => g.key === 'status');
    const popular = status.inputs.find((i: any) => i.key === 'popular');

    expect(popular.isSwitch).toBe(true);
    expect((card.getDefaultSchema() as any).data.main.popular).toBe(false);
  });

  test('PriceCard hides price-yearly/period-yearly fields when parent billing-toggle is off', () => {
    const price = new Price(undefined, { data: { main: { 'billing-toggle': false } } });
    const card = new PriceCard(price as any, { data: { main: {} } });
    const tabs = card.getEditOptionsMainTab() as any[];
    const pricing = tabs[0].inputs.find((g: any) => g.key === 'pricing');
    const keys = pricing.inputs.map((i: any) => i.key);

    expect(keys).not.toContain('price-yearly');
    expect(keys).not.toContain('period-yearly');
  });

  test('PriceCard shows price-yearly/period-yearly fields when parent billing-toggle is on', () => {
    const price = new Price(undefined, { data: { main: { 'billing-toggle': true } } });
    const card = new PriceCard(price as any, { data: { main: {} } });
    const tabs = card.getEditOptionsMainTab() as any[];
    const pricing = tabs[0].inputs.find((g: any) => g.key === 'pricing');
    const keys = pricing.inputs.map((i: any) => i.key);

    expect(keys).toContain('price-yearly');
    expect(keys).toContain('period-yearly');
  });
});

describe('Statistics — count-up option', () => {
  test('getSectionSpecificOptions includes count-up switch, default true', () => {
    const stats = new Statistics(undefined, {});
    const field = (stats['getSectionSpecificOptions']() as any[]).find(o => o.key === 'count-up');

    expect(field?.type).toBe('switch');
    expect(field?.value).toBe(true);
  });

  test('getDefaultSchema seeds count-up: true', () => {
    const stats = new Statistics(undefined, {});
    const schema = stats.getDefaultSchema() as any;

    expect(schema.data.main['count-up']).toBe(true);
  });
});

describe('parseCountUpValue', () => {
  test('parses a plain integer', () => {
    expect(parseCountUpValue('500')).toEqual({ prefix: '', value: 500, suffix: '', decimals: 0 });
  });

  test('preserves a trailing "+" suffix', () => {
    expect(parseCountUpValue('500+')).toMatchObject({ prefix: '', value: 500, suffix: '+' });
  });

  test('preserves a trailing "%" suffix', () => {
    expect(parseCountUpValue('99%')).toMatchObject({ prefix: '', value: 99, suffix: '%' });
  });

  test('preserves a "/7" suffix for "24/7"', () => {
    expect(parseCountUpValue('24/7')).toMatchObject({ prefix: '', value: 24, suffix: '/7' });
  });

  test('preserves decimal precision', () => {
    expect(parseCountUpValue('4.5')).toMatchObject({ value: 4.5, decimals: 1 });
  });

  test('strips thousand separators', () => {
    expect(parseCountUpValue('1,200')).toMatchObject({ value: 1200 });
  });

  test('non-numeric text yields value 0', () => {
    expect(parseCountUpValue('N/A').value).toBe(0);
  });
});

describe('Testimonial — layout option', () => {
  test('getSectionSpecificOptions includes layout select, default grid', () => {
    const t = new Testimonial(undefined, {});
    const field = (t['getSectionSpecificOptions']() as any[]).find(o => o.key === 'layout');

    expect(field?.value).toBe('grid');
    expect(Object.keys(field?.items ?? {})).toEqual(['grid', 'slider']);
  });

  test('readClasses pushes pb-testimonial--slider only for slider layout', () => {
    expect(new Testimonial(undefined, { data: { main: { layout: 'slider' } } }).readClasses()).toContain(
      'pb-testimonial--slider'
    );
    expect(new Testimonial(undefined, { data: { main: { layout: 'grid' } } }).readClasses()).not.toContain(
      'pb-testimonial--slider'
    );
  });

  test('getDefaultSchema seeds layout: grid + rating on every item (rating already existed — verified)', () => {
    const t = new Testimonial(undefined, {});
    const schema = t.getDefaultSchema() as any;

    expect(schema.data.main.layout).toBe('grid');
    for (const item of schema.items) {
      expect(item.data.main.rating).toBeGreaterThan(0);
    }
  });
});

describe('LogoCloud — grayscale-hover option', () => {
  test('getSectionSpecificOptions includes grayscale-hover switch, default true', () => {
    const lc = new LogoCloud(undefined, {});
    const field = (lc['getSectionSpecificOptions']() as any[]).find(o => o.key === 'grayscale-hover');

    expect(field?.type).toBe('switch');
    expect(field?.value).toBe(true);
  });

  test('readClasses pushes pb-logocloud--grayscale by default', () => {
    const lc = new LogoCloud(undefined, {});

    expect(lc.readClasses()).toContain('pb-logocloud--grayscale');
  });

  test('readClasses omits pb-logocloud--grayscale when disabled', () => {
    const lc = new LogoCloud(undefined, { data: { main: { 'grayscale-hover': false } } });

    expect(lc.readClasses()).not.toContain('pb-logocloud--grayscale');
  });
});

import { describe, test, expect } from 'vitest';
import Hero from '../../../sections/Hero';

describe('Hero — options', () => {
  test('getSectionSpecificOptions includes content-max-width spin-number', () => {
    const hero = new Hero(undefined, {});
    const opts = hero['getSectionSpecificOptions']() as any[];
    const field = opts.find(o => o.key === 'content-max-width');

    expect(field).toBeDefined();
    expect(field.type).toBe('spin-number');
    expect(field.options.max).toBe(1600);
  });

  test('getSectionSpecificOptions excludes overlay-opacity when no bg-image', () => {
    const hero = new Hero(undefined, {});
    const opts = hero['getSectionSpecificOptions']() as any[];

    expect(opts.find(o => o.key === 'overlay-opacity')).toBeUndefined();
  });

  test('getSectionSpecificOptions includes overlay-opacity when additional.style.bg-image set', () => {
    const hero = new Hero(undefined, {
      data: { additional: { style: { 'bg-image': '/img/bg.jpg' } } }
    });
    const opts = hero['getSectionSpecificOptions']() as any[];
    const field = opts.find(o => o.key === 'overlay-opacity');

    expect(field).toBeDefined();
    expect(field.type).toBe('spin-number');
    expect(field.options.max).toBe(100);
  });

  test('readStyles emits --hero-content-max-width when content-max-width set', () => {
    const hero = new Hero(undefined, {
      data: { main: { 'content-max-width': 800 } }
    });
    const styles = hero.readStyles() as any;

    expect(styles['--hero-content-max-width']).toBe('800px');
  });

  test('readStyles omits --hero-content-max-width when content-max-width not set', () => {
    const hero = new Hero(undefined, {});
    const styles = hero.readStyles() as any;

    expect(styles['--hero-content-max-width']).toBeUndefined();
  });
});

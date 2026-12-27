import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

vi.mock('../../../sections/render/Hero.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/HeroEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Header.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Text.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Image.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Button.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Badge.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/BaseEditElement.vue', () => ({ default: {} }));

import Hero from '../../../sections/Hero';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('BaseSection — shape dividers (data-attrs + CSS vars)', () => {
  test('no divider keys → no divider attrs/vars', () => {
    const hero = new Hero(undefined, { items: [] });
    const attrs = hero.readAttrs();
    const styles = hero.readStyles();

    expect(attrs['data-divider-top']).toBeUndefined();
    expect(attrs['data-divider-bottom']).toBeUndefined();
    expect(styles['--pb-divider-top-color']).toBeUndefined();
  });

  test('bottom wave divider emits attr + colour/height vars', () => {
    const hero = new Hero(undefined, {
      items: [],
      data: {
        additional: {
          divider: { 'bottom-shape': 'wave', 'bottom-color': '#f8fafc', 'bottom-height': 80 }
        }
      }
    });

    expect(hero.readAttrs()['data-divider-bottom']).toBe('wave');
    expect(hero.readAttrs()['data-divider-bottom-flip']).toBeUndefined();

    const styles = hero.readStyles();

    expect(styles['--pb-divider-bottom-color']).toBe('#f8fafc');
    expect(styles['--pb-divider-bottom-height']).toBe('80px');
  });

  test('top divider with flip emits both attrs', () => {
    const hero = new Hero(undefined, {
      items: [],
      data: {
        additional: {
          divider: { 'top-shape': 'tilt', 'top-flip': true }
        }
      }
    });

    const attrs = hero.readAttrs();

    expect(attrs['data-divider-top']).toBe('tilt');
    expect(attrs['data-divider-top-flip']).toBe('1');
  });

  test('shape "none" is inert', () => {
    const hero = new Hero(undefined, {
      items: [],
      data: {
        additional: {
          divider: { 'top-shape': 'none', 'top-color': '#fff', 'top-height': 60 }
        }
      }
    });

    expect(hero.readAttrs()['data-divider-top']).toBeUndefined();
    expect(hero.readStyles()['--pb-divider-top-color']).toBeUndefined();
  });

  test('divider vars are per-profile overridable (additional bucket)', () => {
    const hero = new Hero(undefined, {
      items: [],
      data: {
        additional: {
          divider: { 'bottom-shape': 'curve', 'bottom-color': '#ffffff' },
          profiles: {
            dark: { divider: { 'bottom-color': '#0f172a' } }
          }
        }
      }
    });

    expect(hero.readStyles()['--pb-divider-bottom-color']).toBe('#ffffff');

    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: null }
    ]);
    store.setActiveProfile('dark');

    expect(hero.readStyles()['--pb-divider-bottom-color']).toBe('#0f172a');
  });
});

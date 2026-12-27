import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

// Mock Vue SFCs to avoid SFC compilation in node env
vi.mock('../../../elements/render/Header.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/HeaderEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/BaseEditElement.vue', () => ({ default: {} }));

import Header from '../../../elements/Header';
import { readColor } from '../../../composables/useThemeColor';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('BaseElement.getMainData — profile-scoped main-tab color/variant fields', () => {
  test('with no profiles configured, getMainData returns the raw main bucket', () => {
    const header = new Header(undefined, { data: { main: { color: '#111111', 'text-variant': 'custom' } } });

    expect(header.getMainData()).toMatchObject({ color: '#111111', 'text-variant': 'custom' });
  });

  test("un-diverged profile falls back to the base main color (not another profile's)", () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: null }
    ]);

    const header = new Header(undefined, { data: { main: { color: '#111111', 'text-variant': 'custom' } } });

    store.setActiveProfile('dark');

    expect(header.getMainData().color).toBe('#111111');
  });

  test('a profile-scoped override on main.profiles.{id} wins for that profile only', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: null }
    ]);

    const header = new Header(undefined, {
      data: {
        main: {
          color: '#111111',
          'text-variant': 'custom',
          profiles: { dark: { color: '#ffffff' } }
        }
      }
    });

    store.setActiveProfile('dark');
    expect(header.getMainData().color).toBe('#ffffff');

    store.setActiveProfile('default');
    expect(header.getMainData().color).toBe('#111111');
  });

  test('non-color main fields (e.g. size) are never profile-scoped even when profiles exist', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: null }
    ]);

    const header = new Header(undefined, { data: { main: { size: 2 } } });

    store.setActiveProfile('dark');
    expect(header.getMainData().size).toBe(2);
  });

  test('readColor() resolves through the profile-scoped main data', () => {
    const store = usePageBuilderStore();

    store.setProfiles([
      { id: 'default', name: 'Default', trigger: null },
      { id: 'dark', name: 'Dark', trigger: null }
    ]);

    const header = new Header(undefined, {
      data: {
        main: {
          color: '#111111',
          'text-variant': 'custom',
          profiles: { dark: { color: '#ffffff' } }
        }
      }
    });

    store.setActiveProfile('dark');
    expect(readColor(header, 'main.color', 'main.text-variant')).toBe('#ffffff');

    store.setActiveProfile('default');
    expect(readColor(header, 'main.color', 'main.text-variant')).toBe('#111111');
  });

  test('hasProfileOverride / clearProfileOverride cover main.profiles', () => {
    const header = new Header(undefined, {
      data: { main: { color: '#111111', profiles: { dark: { color: '#ffffff' } } } }
    });

    expect(header.hasProfileOverride('dark')).toBe(true);
    expect(header.hasProfileOverride('light')).toBe(false);

    header.clearProfileOverride('dark');

    expect(header.hasProfileOverride('dark')).toBe(false);
    expect(header.getMainData().color).toBe('#111111');
  });
});

describe('feature switches gate element option surfaces', () => {
  test('custom-code=false hides the Custom tab; animation=false hides the section', () => {
    const store = usePageBuilderStore();
    const header = new Header(undefined, { data: { main: {} } });

    const tabKeys = () => (header.getEditOptions()[0] as any).items.map((t: any) => t.key);
    const additionalKeys = () =>
      ((header.getEditOptions()[0] as any).items.find((t: any) => t.key === 'additional')?.inputs ?? []).map(
        (i: any) => i.key
      );

    expect(tabKeys()).toContain('custom');
    expect(additionalKeys()).toContain('animation');

    store.setFeatures({ 'custom-code': false, animation: false });

    expect(tabKeys()).not.toContain('custom');
    expect(additionalKeys()).not.toContain('animation');

    store.setFeatures(null);
  });
});

import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const _props = new Map<string, string>();
const documentStub = {
  documentElement: {
    style: {
      setProperty(name: string, value: string) {
        _props.set(name, value);
      },
      getPropertyValue(name: string) {
        return _props.get(name) ?? '';
      }
    }
  }
};

beforeEach(() => {
  setActivePinia(createPinia());
  _props.clear();
  vi.stubGlobal('document', documentStub);
});

describe('usePageBuilderStore — host-driven themes', () => {
  test('defaults to empty themes list (host opt-in)', () => {
    const store = usePageBuilderStore();

    expect(store.availableThemes).toEqual([]);
    expect(store.activeThemeId).toBe('');
  });

  test('setAvailableThemes activates the first theme by default', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([
      { id: 'light', name: 'Light', class: '', defaultColors: ['#3b82f6'] },
      { id: 'dark', name: 'Dark', class: 'dark', defaultColors: ['#60a5fa'] }
    ]);

    expect(store.availableThemes).toHaveLength(2);
    expect(store.activeThemeId).toBe('light');
  });

  test('setAvailableThemes honours an explicit activeId when valid', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes(
      [
        { id: 'light', name: 'Light', class: '' },
        { id: 'dark', name: 'Dark', class: 'dark' }
      ],
      'dark'
    );

    expect(store.activeThemeId).toBe('dark');
  });

  test('setAvailableThemes ignores unknown activeId and falls back to first', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes(
      [
        { id: 'light', name: 'Light', class: '' },
        { id: 'dark', name: 'Dark', class: 'dark' }
      ],
      'nonexistent'
    );

    expect(store.activeThemeId).toBe('light');
  });

  test('setAvailableThemes with empty list resets activeThemeId', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([{ id: 'light', name: 'Light' }]);
    expect(store.activeThemeId).toBe('light');

    store.setAvailableThemes([]);
    expect(store.activeThemeId).toBe('');
  });

  test('setActiveTheme writes defaultColors to CSS vars when no override exists', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([
      { id: 'light', name: 'Light', defaultColors: ['#aaaaaa', '#bbbbbb'] },
      { id: 'dark', name: 'Dark', class: 'dark', defaultColors: ['#111111', '#222222'] }
    ]);

    store.setActiveTheme('dark');

    expect(store.activeThemeId).toBe('dark');
    expect(_props.get('--pb-brand-color-1')).toBe('#111111');
    expect(_props.get('--pb-brand-color-2')).toBe('#222222');
  });

  test('setActiveTheme is a no-op for unknown theme id', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([{ id: 'light', name: 'Light' }]);

    store.setActiveTheme('nonexistent');

    expect(store.activeThemeId).toBe('light');
  });

  test('getActiveThemeClass returns the host-supplied class', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([
      { id: 'light', name: 'Light', class: '' },
      { id: 'dark', name: 'Dark', class: 'theme-dark' }
    ]);

    expect(store.getActiveThemeClass()).toBe('');

    store.setActiveTheme('dark');
    expect(store.getActiveThemeClass()).toBe('theme-dark');
  });

  test('getActiveThemeClass returns empty string when no themes registered', () => {
    const store = usePageBuilderStore();

    expect(store.getActiveThemeClass()).toBe('');
  });

  test('setBrandKit mirrors the active theme palette into themePalettes', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([
      { id: 'light', name: 'Light' },
      { id: 'dark', name: 'Dark' }
    ]);

    store.setBrandKit({ colors: ['#111', '#222', '#333', '#444', '#555'] });

    expect(store.themePalettes.light.colors).toEqual(['#111', '#222', '#333', '#444', '#555']);
    // Dark should not have been touched
    expect(store.themePalettes.dark).toBeUndefined();
  });

  test('switching theme restores the previously edited palette', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([
      { id: 'light', name: 'Light', defaultColors: ['#aaa'] },
      { id: 'dark', name: 'Dark', defaultColors: ['#000'] }
    ]);

    store.setBrandKit({ colors: ['#ff0000', '#00ff00'] });
    expect(store.brandKit.colors[0]).toBe('#ff0000');

    store.setActiveTheme('dark');
    store.setBrandKit({ colors: ['#0000ff'] });

    store.setActiveTheme('light');
    expect(store.brandKit.colors[0]).toBe('#ff0000');
    expect(_props.get('--pb-brand-color-1')).toBe('#ff0000');

    store.setActiveTheme('dark');
    expect(store.brandKit.colors[0]).toBe('#0000ff');
    expect(_props.get('--pb-brand-color-1')).toBe('#0000ff');
  });

  test('setThemePalette edits a theme without switching to it', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([
      { id: 'light', name: 'Light', defaultColors: ['#aaa'] },
      { id: 'dark', name: 'Dark', defaultColors: ['#000'] }
    ]);

    store.setThemePalette('dark', {
      colors: ['#deadbe', '#ef0000'],
      fonts: { heading: '', body: '' },
      radius: 'lg'
    });

    // Active is still light — CSS vars not changed by editing dark
    expect(store.activeThemeId).toBe('light');
    expect(store.themePalettes.dark.colors).toEqual(['#deadbe', '#ef0000']);

    // Switching to dark applies the edited palette
    store.setActiveTheme('dark');
    expect(_props.get('--pb-brand-color-1')).toBe('#deadbe');
  });

  test('setThemePalettes loads a full palette map from persisted schema', () => {
    const store = usePageBuilderStore();

    store.setAvailableThemes([
      { id: 'light', name: 'Light' },
      { id: 'dark', name: 'Dark' }
    ]);

    store.setThemePalettes({
      light: { colors: ['#aabbcc'], fonts: { heading: '', body: '' }, radius: 'md' },
      dark: { colors: ['#112233'], fonts: { heading: '', body: '' }, radius: 'sm' }
    });

    expect(store.themePalettes.light.colors[0]).toBe('#aabbcc');
    expect(store.themePalettes.dark.colors[0]).toBe('#112233');
    // Active theme refreshed from persisted palette
    expect(_props.get('--pb-brand-color-1')).toBe('#aabbcc');
  });
});

import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import OptionsModalDef from '../../../editor/OptionsModal.vue';
import { mirrorActiveProfileIntoOptions } from '../../../views/editor/pageOptions';

// <html> as the store writes to it, with removal, so a role the author clears can be seen going away.
const _props = new Map<string, string>();
const documentStub = {
  documentElement: {
    style: {
      setProperty: (name: string, value: string) => _props.set(name, value),
      removeProperty: (name: string) => _props.delete(name),
      getPropertyValue: (name: string) => _props.get(name) ?? ''
    }
  }
};

const base = { colors: ['#7c3917', '#5b8a72'], fonts: { heading: '', body: '' }, radius: 'md' as const };

beforeEach(() => {
  setActivePinia(createPinia());
  _props.clear();
  vi.stubGlobal('document', documentStub);
});

describe('brand roles in the store', () => {
  test('an explicit role is published as --pb-color-* on <html> and taken off again when cleared', () => {
    const store = usePageBuilderStore();

    store.setBrandKit({ ...base, roles: { surface: '#fafafa' } });
    expect(_props.get('--pb-color-surface')).toBe('#fafafa');
    expect(_props.get('--pb-role-surface')).toBe('#fafafa');

    store.setBrandKit({ ...base, roles: {} });
    expect(_props.has('--pb-color-surface')).toBe(false);
    expect(_props.get('--pb-role-surface')).toBe('#ffffff');
    expect(store.brandKit).not.toHaveProperty('roles');
  });

  test('a legacy palette publishes no --pb-color-* role token at all', () => {
    const store = usePageBuilderStore();

    store.setBrandKit(base);

    expect([..._props.keys()].filter(name => name.startsWith('--pb-color-'))).toEqual([]);
    expect(_props.get('--pb-role-primary')).toBe('#7c3917');
  });

  test('the dark profile has the roles of its own palette, not the light profile ones', () => {
    const store = usePageBuilderStore();

    store.setProfiles(
      [
        { id: 'light', name: 'Light' },
        { id: 'dark', name: 'Dark', appearance: 'dark' }
      ],
      'light'
    );
    store.setProfilePalettes({
      light: { ...base, roles: { surface: '#fffaf0', primary: '#7c3917' } },
      dark: { ...base, roles: { surface: '#211812' } }
    });

    store.setActiveProfile('light');
    expect(_props.get('--pb-color-surface')).toBe('#fffaf0');
    expect(_props.get('--pb-color-primary')).toBe('#7c3917');

    store.setActiveProfile('dark');
    expect(_props.get('--pb-color-surface')).toBe('#211812');
    // Not set by the dark palette: gone, and the host's own dark value shows through.
    expect(_props.has('--pb-color-primary')).toBe(false);
    // The role itself still resolves, from the dark defaults.
    expect(_props.get('--pb-role-text')).toBe('#b4b7bd');
  });

  test('an edited dark palette without roles has none, and a never-edited profile mirrors the base roles', () => {
    const store = usePageBuilderStore();

    store.setProfiles(
      [
        { id: 'light', name: 'Light' },
        { id: 'dark', name: 'Dark', appearance: 'dark' },
        { id: 'print', name: 'Print' }
      ],
      'light'
    );
    store.setProfilePalettes({ light: { ...base, roles: { surface: '#fffaf0' } }, dark: { ...base } });

    store.setActiveProfile('dark');
    expect(_props.has('--pb-color-surface')).toBe(false);

    store.setActiveProfile('print');
    expect(_props.get('--pb-color-surface')).toBe('#fffaf0');
  });

  test('the palette saved for a profile holds only the roles that were set', () => {
    const store = usePageBuilderStore();

    store.setProfiles([{ id: 'default', name: 'Default' }]);
    store.setBrandKit(base);
    expect(store.profilePalettes.default).not.toHaveProperty('roles');

    store.setBrandKit({ ...base, roles: { accent: '#ff00aa' } });
    expect(store.profilePalettes.default.roles).toEqual({ accent: '#ff00aa' });
  });
});

describe('brand roles in the Brand tab', () => {
  const watcher = (OptionsModalDef as any).watch['currentData.brand'].handler;

  test('only the roles the author filled in reach the brand kit', () => {
    const store = usePageBuilderStore();

    watcher.call(
      { pageBuilderStore: store },
      {
        color1: '#7c3917',
        'role-primary': '#112233',
        'role-surface': '',
        'role-text': undefined,
        radius: 'md'
      }
    );

    expect(store.brandKit.roles).toEqual({ primary: '#112233' });
  });

  test('a brand tab with no role filled in leaves the kit without roles', () => {
    const store = usePageBuilderStore();

    watcher.call({ pageBuilderStore: store }, { color1: '#7c3917', radius: 'md' });

    expect(store.brandKit).not.toHaveProperty('roles');
  });

  test('the tab shows the roles of the active profile and no empty role key', () => {
    const store = usePageBuilderStore();
    const ctx: any = { pageBuilderStore: store, pageOptions: { brand: { 'role-text': '#000000' } } };

    store.setBrandKit({ ...base, roles: { primary: '#112233' } });
    mirrorActiveProfileIntoOptions(ctx);

    expect(ctx.pageOptions.brand['role-primary']).toBe('#112233');
    expect(ctx.pageOptions.brand).not.toHaveProperty('role-text');
  });
});

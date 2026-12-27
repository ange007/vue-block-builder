import { describe, test, expect } from 'vitest';
import { pluginRegistry, createPluginRegistry } from 'vue-edit-form-inputs';
import type { InputPlugin } from 'vue-edit-form-inputs';

const stubPlugin = (type: string, marker: string): InputPlugin => ({
  name: `Stub ${type} (${marker})`,
  type,
  component: { name: `${type}-${marker}` } as any,
  kind: 'input'
});

describe('createPluginRegistry — overlay semantics', () => {
  test('falls through to parent on miss', () => {
    const parent = createPluginRegistry();

    parent.register(stubPlugin('image', 'parent'));

    const child = createPluginRegistry(parent);

    expect(child.has('image')).toBe(true);
    expect(child.get('image')).toMatchObject({ name: 'image-parent' });
  });

  test('child override wins over parent', () => {
    const parent = createPluginRegistry();

    parent.register(stubPlugin('image', 'parent'));
    const child = createPluginRegistry(parent);

    child.register(stubPlugin('image', 'child'));

    expect(child.get('image')).toMatchObject({ name: 'image-child' });
    // Parent unaffected
    expect(parent.get('image')).toMatchObject({ name: 'image-parent' });
  });

  test('child writes do not leak into parent', () => {
    const parent = createPluginRegistry();
    const child = createPluginRegistry(parent);

    child.register(stubPlugin('select', 'child-only'));

    expect(parent.has('select')).toBe(false);
    expect(child.has('select')).toBe(true);
  });

  test('getAll merges parent + child with child precedence', () => {
    const parent = createPluginRegistry();

    parent.register(stubPlugin('image', 'parent'));
    parent.register(stubPlugin('editor', 'parent'));

    const child = createPluginRegistry(parent);

    child.register(stubPlugin('image', 'child'));

    const all = child.getAll();

    expect(all.size).toBe(2);
    expect(all.get('image')?.name).toBe('Stub image (child)');
    expect(all.get('editor')?.name).toBe('Stub editor (parent)');
  });

  test('without parent behaves as standalone registry', () => {
    const reg = createPluginRegistry();

    expect(reg.has('image')).toBe(false);
    reg.register(stubPlugin('image', 'solo'));
    expect(reg.get('image')).toMatchObject({ name: 'image-solo' });
  });

  test('global pluginRegistry singleton has no parent', () => {
    // Sanity — singleton should not chain to anything; isolated overlay
    // with global as parent must correctly query global state.
    const overlay = createPluginRegistry(pluginRegistry);
    // Register on global, observe via overlay
    const probe = stubPlugin('__overlay-probe__', 'global');

    pluginRegistry.register(probe);
    try {
      expect(overlay.has('__overlay-probe__')).toBe(true);
      expect(overlay.get('__overlay-probe__')).toMatchObject({ name: '__overlay-probe__-global' });
    } finally {
      pluginRegistry.unregister('__overlay-probe__');
    }
  });
});

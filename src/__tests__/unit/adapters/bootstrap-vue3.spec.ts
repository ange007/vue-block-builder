import { describe, test, expect } from 'vitest';
import { createBootstrapVue3Adapter } from '../../../adapters/vue3/bootstrap-vue3';
import type { UIAdapterComponents } from '../../../adapters/base/UIAdapter';

describe('createBootstrapVue3Adapter', () => {
  test('returns adapter with correct name and vueVersion', () => {
    const adapter = createBootstrapVue3Adapter();

    expect(adapter.name).toBe('bootstrap-vue3');
    expect(adapter.vueVersion).toBe(3);
  });

  test('has all required UIAdapterComponents keys', () => {
    const adapter = createBootstrapVue3Adapter();
    const required: (keyof UIAdapterComponents)[] = [
      'button',
      'buttonGroup',
      'card',
      'cardBody',
      'cardText',
      'dropdown',
      'dropdownItem',
      'dropdownDivider',
      'icon',
      'modal',
      'sidebar',
      'tabs',
      'tab',
      'link',
      'tooltip',
      'row',
      'col',
      'container',
      'avatar',
      'badge',
      'listGroup',
      'listGroupItem'
    ];

    for (const key of required) {
      expect(adapter.components[key]).toBeDefined();
    }
  });

  test('sidebar maps to BOffcanvas', () => {
    const adapter = createBootstrapVue3Adapter();

    expect(adapter.components.sidebar).toBe('BOffcanvas');
  });

  test('icon is a component object (not a string)', () => {
    const adapter = createBootstrapVue3Adapter();

    expect(typeof adapter.components.icon).toBe('object');
  });

  test('string components use PascalCase B* prefix', () => {
    const adapter = createBootstrapVue3Adapter();
    const stringComponents = Object.entries(adapter.components).filter(([, v]) => typeof v === 'string') as [
      string,
      string
    ][];

    for (const [key, val] of stringComponents) {
      expect(val).toMatch(/^B[A-Z]/);
    }
  });
});

import { describe, test, expect, beforeEach } from 'vitest';
import {
  registerAdapter,
  setAdapter,
  getAdapter,
  registerSection,
  registerBlock,
  registerElement,
  overrideTemplate,
  clearAdapterRegistry
} from '../../adapters/registry';
import { createEmptyTemplates } from '../../adapters/base/UIAdapter';
import type { UIAdapter } from '../../adapters/base/UIAdapter';
import { createTailwindVue3Adapter } from '../../adapters/vue3/tailwind-vue3';

const makeAdapter = (name: string): UIAdapter => ({
  name,
  vueVersion: 2,
  components: {} as any,
  templates: createEmptyTemplates()
});

describe('adapter registry', () => {
  beforeEach(() => clearAdapterRegistry());

  test('registerAdapter stores adapter by name', () => {
    const a = makeAdapter('test-adapter');

    registerAdapter(a);
    expect(getAdapter('test-adapter')).toBe(a);
  });

  test('setAdapter changes active adapter', () => {
    const a = makeAdapter('alpha');
    const b = makeAdapter('beta');

    registerAdapter(a);
    registerAdapter(b);
    setAdapter('alpha');
    expect(getAdapter()).toBe(a);
    setAdapter('beta');
    expect(getAdapter()).toBe(b);
  });

  test('getAdapter returns active when set', () => {
    const a = makeAdapter('default-adapter');

    registerAdapter(a);
    setAdapter('default-adapter');
    expect(getAdapter()).toBe(a);
  });

  test('registerSection adds template fn to active adapter', () => {
    const a = makeAdapter('a');

    registerAdapter(a);
    setAdapter('a');
    const fn = () => Promise.resolve({} as any);

    registerSection('hero', 'a', 'render', fn);
    expect(a.templates!.sections.render['hero']).toBe(fn);
  });

  test('registerBlock adds template fn', () => {
    const a = makeAdapter('a');

    registerAdapter(a);
    setAdapter('a');
    const fn = () => Promise.resolve({} as any);

    registerBlock('card', 'a', 'render', fn);
    expect(a.templates!.blocks.render['card']).toBe(fn);
  });

  test('registerElement adds template fn', () => {
    const a = makeAdapter('a');

    registerAdapter(a);
    setAdapter('a');
    const fn = () => Promise.resolve({} as any);

    registerElement('text', 'a', 'render', fn);
    expect(a.templates!.elements.render['text']).toBe(fn);
  });

  test('overrideTemplate replaces existing template', () => {
    const a = makeAdapter('a');
    const original = () => Promise.resolve({} as any);
    const replacement = () => Promise.resolve({} as any);

    a.templates!.sections.render['hero'] = original;
    registerAdapter(a);
    setAdapter('a');
    overrideTemplate('sections', 'render', 'hero', 'a', replacement);
    expect(a.templates!.sections.render['hero']).toBe(replacement);
  });

  test('registerAdapter normalizes missing templates field', () => {
    const a: UIAdapter = { name: 'no-tpl', vueVersion: 2, components: {} as any };

    registerAdapter(a);
    expect(a.templates).toBeDefined();
    expect(a.templates!.sections.render).toEqual({});
  });

  test('registering same name twice replaces previous', () => {
    const a = makeAdapter('dup');
    const b = makeAdapter('dup');

    registerAdapter(a);
    registerAdapter(b);
    expect(getAdapter('dup')).toBe(b);
  });

  test('setAdapter with unregistered name does not change current', () => {
    const a = makeAdapter('only');

    registerAdapter(a);
    setAdapter('only');
    setAdapter('does-not-exist');
    expect(getAdapter()).toBe(a);
  });

  test('getAdapter returns undefined when no adapter is set', () => {
    expect(getAdapter()).toBeUndefined();
  });
});

test('tailwind-vue3 adapter has correct name and templates', () => {
  const a = createTailwindVue3Adapter();

  expect(a.name).toBe('tailwind-vue3');
  expect(a.templates).toBeDefined();
  expect(typeof a.templates!.sections.render['hero']).toBe('object');
  expect(typeof a.templates!.blocks.render['card']).toBe('object');
  expect(typeof a.templates!.elements.render['text']).toBe('object');
});

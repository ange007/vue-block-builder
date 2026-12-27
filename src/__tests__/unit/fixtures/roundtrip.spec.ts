// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { SchemaElementList } from '../../../core/SchemaParser';
import { getRegisteredBlocks } from '../../../core/PluginRegistry';
import Render from '../../../views/Render.vue';
import type { TBaseElementStructure } from '../../../core/interfaces';

const FIXTURE_ROOT = resolve(__dirname, '../../../../fixtures');

function readPage(name: string): TBaseElementStructure[] {
  return JSON.parse(readFileSync(resolve(FIXTURE_ROOT, name), 'utf-8')) as TBaseElementStructure[];
}

function roundTrip(page: TBaseElementStructure[]): TBaseElementStructure[] {
  const a = new SchemaElementList(null);

  a.parse(page);
  const first = a.toArray();

  expect(first.length).toBeGreaterThan(0);
  const b = new SchemaElementList(null);

  b.parse(first);
  const second = b.toArray();

  expect(second).toEqual(first);

  return second;
}

describe('schema round-trip fixtures', () => {
  const pages: Record<string, TBaseElementStructure[]> = {
    stories: readPage('stories.json'),
    'legacy-shapes': readPage('legacy-shapes.json')
  };

  it.each(Object.entries(pages))('round-trips %s', (_name, page) => {
    roundTrip(page);
  });

  it('round-trips a synthetic page from getRegisteredBlocks()', () => {
    const page = getRegisteredBlocks().map(b => ({ identifier: b.getIdentifier?.() ?? (b as any)._identifier }));

    roundTrip(page);
  });

  it.each(Object.entries(pages))('renders %s without console errors', async (_name, page) => {
    setActivePinia(createPinia());
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const wrapper = mount(Render as any, { props: { schema: page } } as any);

    await wrapper.vm.$nextTick();
    expect(errorSpy).not.toHaveBeenCalled();
    (wrapper as any).unmount?.() ?? (wrapper as any).destroy?.();
    errorSpy.mockRestore();
  });
});

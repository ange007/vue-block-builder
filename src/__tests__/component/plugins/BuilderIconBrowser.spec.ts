// @vitest-environment jsdom
import { describe, test, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import BuilderIconBrowser from '../../../editor-inputs/BuilderIconBrowser.vue';

const mountOpts = { mocks: { $t: (k: string) => k } };

describe('BuilderIconBrowser', () => {
  test('shows curated groups by default with no search', () => {
    const w = mount(BuilderIconBrowser, mountOpts);

    expect(w.findAll('.pb-icon-browser__group').length).toBeGreaterThan(0);
    expect(w.find('.pb-icon-browser__flat-cells').exists()).toBe(false);
  });

  test('typing a search query switches to a flat filtered grid', async () => {
    const w = mount(BuilderIconBrowser, mountOpts);

    await w.find('.pb-icon-browser__search').setValue('lightning');
    expect(w.find('.pb-icon-browser__flat-cells').exists()).toBe(true);
    expect(w.find('.pb-icon-browser__group').exists()).toBe(false);

    const cells = w.findAll('.pb-icon-browser__cell');

    expect(cells.length).toBeGreaterThan(0);

    // `findAll` returns an array in @vue/test-utils 2; v1 returned a wrapper with a
    // `wrappers` array on it. The specs are shared by both suites, so both shapes are read.
    for (const cell of (cells as any).wrappers ?? cells) {
      expect(cell.attributes('title')).toContain('lightning');
    }
  });

  test('shows the empty state when the search matches nothing', async () => {
    const w = mount(BuilderIconBrowser, mountOpts);

    await w.find('.pb-icon-browser__search').setValue('zzz-not-a-real-icon-zzz');
    expect(w.find('.pb-icon-browser__empty').exists()).toBe(true);
    expect(w.findAll('.pb-icon-browser__cell').length).toBe(0);
  });

  test('clicking a cell emits select with the icon name', async () => {
    const w = mount(BuilderIconBrowser, mountOpts);

    await w.find('.pb-icon-browser__search').setValue('lightning-charge-fill');
    await w.find('.pb-icon-browser__cell').trigger('click');

    expect(w.emitted('select')).toBeTruthy();
    expect(w.emitted('select')![0]).toEqual(['lightning-charge-fill']);
  });

  test('marks the currently-selected icon active', async () => {
    const w = mount(BuilderIconBrowser, { ...mountOpts, propsData: { selectedIcon: 'lightning-charge-fill' } });

    await w.find('.pb-icon-browser__search').setValue('lightning-charge-fill');
    expect(w.find('.pb-icon-browser__cell').classes()).toContain('is-active');
  });

  test('typing a custom name in the details box emits select', async () => {
    const w = mount(BuilderIconBrowser, mountOpts);
    const customInput = w.find('.pb-icon-browser__custom input');

    await customInput.setValue('my-custom-icon');
    await customInput.trigger('change');

    expect(w.emitted('select')![0]).toEqual(['my-custom-icon']);
  });

  test('a host-supplied catalog with no groups always renders the flat grid, even with an empty search', () => {
    const w = mount(BuilderIconBrowser, {
      ...mountOpts,
      propsData: { catalog: ['alpha', 'beta', 'gamma'], groups: [] }
    });

    expect(w.find('.pb-icon-browser__group').exists()).toBe(false);
    expect(w.find('.pb-icon-browser__flat-cells').exists()).toBe(true);
    expect(w.findAll('.pb-icon-browser__cell').length).toBe(3);
  });
});

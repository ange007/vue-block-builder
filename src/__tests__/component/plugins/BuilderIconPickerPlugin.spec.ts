// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';

const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: {
    button: 'button',
    buttonGroup: 'div',
    dropdown: 'div',
    dropdownItem: 'button',
    dropdownDivider: 'hr',
    card: 'div',
    cardBody: 'div',
    cardText: 'p',
    modal: 'div',
    tabs: 'div',
    tab: 'div',
    icon: 'span',
    link: 'a',
    tooltip: 'span',
    sidebar: 'div',
    row: 'div',
    col: 'div',
    container: 'div',
    avatar: 'div',
    badge: 'span',
    listGroup: 'ul',
    listGroupItem: 'li'
  }
};

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => ({ components: _testAdapter.components }),
  provideUIAdapter: () => {},
  useAdapterComponent: (key: string) => (_testAdapter.components as any)[key]
}));

import BuilderIconPickerPlugin from '../../../editor-inputs/BuilderIconPickerPlugin.vue';

const mountOpts = { mocks: { $t: (k: string) => k } };

describe('BuilderIconPickerPlugin — icons.mode', () => {
  test('default (no config) is "both": inline grid AND a modal browse button both render', () => {
    const w = mount(BuilderIconPickerPlugin, mountOpts);

    expect(w.findComponent({ name: 'PbBuilderIconBrowser' }).exists()).toBe(true);
    expect(w.find('.pb-icon-picker-plugin__browse-btn').exists()).toBe(true);
  });

  test('mode: "inline" renders the inline grid with no modal/browse button', () => {
    const w = mount(BuilderIconPickerPlugin, {
      ...mountOpts,
      provide: { pbBuilderIconConfig: { mode: 'inline' } }
    });

    expect(w.findComponent({ name: 'PbBuilderIconBrowser' }).exists()).toBe(true);
    expect(w.find('.pb-icon-picker-plugin__browse-btn').exists()).toBe(false);
  });

  test('mode: "modal" renders only a Browse button, no inline grid, until clicked', async () => {
    const w = mount(BuilderIconPickerPlugin, {
      ...mountOpts,
      provide: { pbBuilderIconConfig: { mode: 'modal' } }
    });

    // Inline browser only mounts once modalOpen flips true (v-if="modalOpen" inside
    // the modal component) — with a plain 'div' stand-in for ui.modal, the browser
    // is NOT gated by the modal's own visibility, so open the modal explicitly.
    expect(w.find('.pb-icon-picker-plugin__browse-btn').exists()).toBe(true);
    expect(w.findComponent({ name: 'PbBuilderIconBrowser' }).exists()).toBe(false);

    await w.find('.pb-icon-picker-plugin__browse-btn').trigger('click');
    expect(w.findComponent({ name: 'PbBuilderIconBrowser' }).exists()).toBe(true);
  });

  test('selecting an icon from the modal browser closes the modal and emits update:modelValue', async () => {
    const w = mount(BuilderIconPickerPlugin, {
      ...mountOpts,
      provide: { pbBuilderIconConfig: { mode: 'modal' } }
    });

    await w.find('.pb-icon-picker-plugin__browse-btn').trigger('click');
    expect((w.vm as any).modalOpen).toBe(true);

    w.findComponent({ name: 'PbBuilderIconBrowser' }).vm.$emit('select', 'rocket-takeoff-fill');
    await w.vm.$nextTick();

    expect(w.emitted('update:modelValue')![0]).toEqual(['rocket-takeoff-fill']);
    expect((w.vm as any).modalOpen).toBe(false);
  });

  test('a host-supplied catalog overrides the curated list and clears groups', () => {
    const w = mount(BuilderIconPickerPlugin, {
      ...mountOpts,
      provide: { pbBuilderIconConfig: { mode: 'inline', catalog: ['alpha', 'beta'] } }
    });

    const browser = w.findComponent({ name: 'PbBuilderIconBrowser' });

    expect(browser.props('catalog')).toEqual(['alpha', 'beta']);
    expect(browser.props('groups')).toEqual([]);
  });

  test('clicking the clear button on a set value emits an empty string', async () => {
    const w = mount(BuilderIconPickerPlugin, { ...mountOpts, propsData: { modelValue: 'gem' } });

    await w.find('.pb-icon-picker-plugin__clear').trigger('click');
    expect(w.emitted('update:modelValue')![0]).toEqual(['']);
  });
});

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import LayersPanel from '../../../editor/LayersPanel.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

/**
 * The layers tree on the Vue 3 line, with the REAL vuedraggable 4.
 *
 * vuedraggable 4 draws its rows through an `item` slot and throws "draggable element must have an
 * item slot" when it gets the default slot instead - the tree used to be empty on Vue 3. The panel
 * now goes through PbDraggable, which owns that difference.
 */
const fakeElement = (id: string, children: any[] = []) => {
  const el: any = {
    getId: () => id,
    getIdentifier: () => `type-${id}`,
    getProp: () => undefined,
    getMetaField: () => undefined,
    getParent: () => null,
    getItems: () => ({ list: () => children }),
    constructor: { getTitle: () => `Title ${id}`, getIcon: () => 'box' }
  };

  return el;
};

const structureOf = (list: any[]) => ({ list: () => list, reorder: () => undefined });

const mountPanel = (list: any[]) => {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().layersPanel.isShow = true;

  return mount(LayersPanel as any, {
    props: { pageStructure: structureOf(list) },
    global: { plugins: [pinia] }
  });
};

describe('LayersPanel on Vue 3 (real vuedraggable 4)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders one node per root section', () => {
    const wrapper = mountPanel([fakeElement('a'), fakeElement('b'), fakeElement('c')]);

    expect(wrapper.findAll('.pb-layers-panel__tree > .pb-layer-node')).toHaveLength(3);
    expect(wrapper.text()).toContain('Title a');
    expect(wrapper.text()).toContain('Title c');
  });

  it('renders nested children inside their parent', () => {
    const wrapper = mountPanel([fakeElement('a', [fakeElement('a1'), fakeElement('a2')]), fakeElement('b')]);

    expect(wrapper.findAll('.pb-layers-panel__tree > .pb-layer-node')).toHaveLength(2);
    expect(wrapper.findAll('.pb-layer-node__children > .pb-layer-node')).toHaveLength(2);
    expect(wrapper.text()).toContain('Title a2');
  });
});

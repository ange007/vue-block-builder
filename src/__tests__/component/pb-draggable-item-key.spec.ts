// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';

import PbDraggable, { defaultItemKey } from '../../components/PbDraggable.vue';

/**
 * PbDraggable's Vue 3 branch gives vuedraggable 4 a stable row identity (`item-key`). Without one
 * every row got the key `undefined`.
 */
const slot = `<template #default="{ element }"><li class="row">{{ element.label }}</li></template>`;

const render = (rows: any[], extra: Record<string, unknown> = {}) =>
  mount({
    components: { PbDraggable },
    data: () => ({ rows, extra }),
    template: `<pb-draggable v-model="rows" tag="ul" v-bind="extra">${slot}</pb-draggable>`
  } as any);

afterEach(() => vi.restoreAllMocks());

describe('PbDraggable item-key (Vue 3)', () => {
  it('hands vuedraggable a defined item-key and renders every row', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const wrapper = render([
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' }
    ]);
    const inner = wrapper.findComponent({ name: 'draggable' });

    expect(wrapper.findAll('li.row')).toHaveLength(3);
    expect(inner.props('itemKey')).toBeDefined();
    expect(warn.mock.calls.map(c => String(c[0])).filter(m => /item-?key/i.test(m))).toEqual([]);
  });

  it('an explicit itemKey prop reaches vuedraggable', () => {
    const wrapper = render([{ slug: 'x', label: 'X' }], { itemKey: 'slug' });

    expect(wrapper.findComponent({ name: 'draggable' }).props('itemKey')).toBe('slug');
  });
});

describe('defaultItemKey', () => {
  it('reads getId(), id and uid, and never returns undefined', () => {
    expect(defaultItemKey({ getId: () => 'g1' })).toBe('g1');
    expect(defaultItemKey({ id: 7 })).toBe(7);
    expect(defaultItemKey({ uid: 'u' })).toBe('u');
    expect(defaultItemKey('plain')).toBe('plain');
  });

  it('gives identity-less rows distinct, stable keys', () => {
    const a = {};
    const b = {};

    expect(defaultItemKey(a)).toBeDefined();
    expect(defaultItemKey(a)).toBe(defaultItemKey(a));
    expect(defaultItemKey(a)).not.toBe(defaultItemKey(b));
  });
});

import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { SchemaElementList } from '../../../core/SchemaParser';
import { clearRegistry, registerPlugin, registerFallbackBlock } from '../../../core/PluginRegistry';
import BaseElement from '../../../core/BaseElement';
import UnknownElement from '../../../elements/Unknown';
import { unreadableBlocks } from '../../../core/unreadableBlocks';

class Leaf extends BaseElement {
  static _identifier = 'test-leaf';
  static getEditTemplate() {
    return undefined;
  }
  static getRenderTemplate() {
    return undefined;
  }
  static getIcon() {
    return undefined;
  }
  static getTitle() {
    return 'Leaf';
  }
  static getDescription() {
    return '';
  }
}

class Box extends BaseElement {
  static _identifier = 'test-box';
  static getEditTemplate() {
    return undefined;
  }
  static getRenderTemplate() {
    return undefined;
  }
  static getIcon() {
    return undefined;
  }
  static getTitle() {
    return 'Box';
  }
  static getDescription() {
    return '';
  }
}

// A page saved with a newer block library: some identifiers are not registered here.
const unknownRaw = () => ({
  identifier: 'from-a-newer-library',
  props: { zeta: 1 },
  id: 'keep-this-id',
  data: {},
  items: [
    { identifier: 'test-leaf', id: 'child-a', props: {}, data: {} },
    { identifier: 'also-unknown', whatever: 'x' }
  ]
});

const leaf = () => ({ identifier: 'test-leaf', props: {}, data: {} });

describe('unreadableBlocks: collects parse error identifiers from every nesting level', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    clearRegistry();
    registerPlugin({ name: 'test', elements: [Leaf, Box] as any });
    registerFallbackBlock(UnknownElement as any);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  test('root-level unknown identifiers are returned', () => {
    const list = new SchemaElementList(undefined as any).parse([leaf(), unknownRaw(), leaf()] as any);

    expect(unreadableBlocks(list)).toEqual(['from-a-newer-library']);
  });

  test('root first, then nested (Section holding another unknown)', () => {
    const list = new SchemaElementList(undefined as any).parse([
      { identifier: 'from-a-newer-library', props: {}, data: {} },
      { identifier: 'test-box', props: {}, data: {}, items: [{ identifier: 'also-unknown', props: {}, data: {} }] }
    ] as any);

    expect(unreadableBlocks(list)).toEqual(['from-a-newer-library', 'also-unknown']);
  });

  test('a page with no unreadable blocks returns []', () => {
    const list = new SchemaElementList(undefined as any).parse([
      leaf(),
      { identifier: 'test-box', props: {}, data: {}, items: [leaf()] }
    ] as any);

    expect(unreadableBlocks(list)).toEqual([]);
  });
});

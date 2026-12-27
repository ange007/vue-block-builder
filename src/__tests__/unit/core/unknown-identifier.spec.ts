import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { SchemaElementList } from '../../../core/SchemaParser';
import { clearRegistry, registerPlugin, registerFallbackBlock } from '../../../core/PluginRegistry';
import BaseElement from '../../../core/BaseElement';
import UnknownElement from '../../../elements/Unknown';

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

// A page saved with a newer block library: its identifier is registered nowhere here. Key order
// and odd values are on purpose: the node must come back byte-equal.
const unknownRaw = () => ({
  identifier: 'from-a-newer-library',
  props: { zeta: 1, alpha: [1, 2, { deep: true }] },
  id: 'keep-this-id',
  data: { main: { title: { en: 'Hi', uk: 'Привіт' } }, custom: null },
  items: [
    { identifier: 'test-leaf', id: 'child-a', props: {}, data: { main: { text: 'nested known' } } },
    { identifier: 'also-unknown', whatever: 'x' }
  ]
});

const leaf = (text: string) => ({ identifier: 'test-leaf', props: {}, data: { main: { text } } });

describe('SchemaElementList.parse: an unknown identifier does not cut the page', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    clearRegistry();
    registerPlugin({ name: 'test', elements: [Leaf, Box] as any });
    registerFallbackBlock(UnknownElement as any);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  test('root level: nodes after the unknown one are kept, the unknown one round-trips byte-equal', () => {
    const raw = unknownRaw();
    const rawJson = JSON.stringify(raw);
    const list = new SchemaElementList(undefined as any).parse([leaf('first'), raw, leaf('third')] as any);

    expect(list.count()).toBe(3);
    expect(list.list().map(i => i.getIdentifier())).toEqual(['test-leaf', '__unknown', 'test-leaf']);

    const out = list.toArray();

    expect(out).toHaveLength(3);
    expect(JSON.stringify(out[1])).toBe(rawJson);
    expect((out[2] as any).data.main.text).toBe('third');
    // reading does not mutate the caller's object either
    expect(JSON.stringify(raw)).toBe(rawJson);
  });

  test('nested level: a Box holding [known, unknown, known] keeps all three', () => {
    const raw = unknownRaw();
    const rawJson = JSON.stringify(raw);
    const list = new SchemaElementList(undefined as any).parse([
      { identifier: 'test-box', props: {}, data: {}, items: [leaf('a'), raw, leaf('c')] },
      leaf('after the box')
    ] as any);

    expect(list.count()).toBe(2);
    expect(list.list()[0].getItems().count()).toBe(3);

    const out = list.toArray() as any[];

    expect(out[0].items).toHaveLength(3);
    expect(JSON.stringify(out[0].items[1])).toBe(rawJson);
    expect(out[0].items[2].data.main.text).toBe('c');
    expect(out[1].data.main.text).toBe('after the box');
  });

  test('children of an unknown node are not re-created as blocks', () => {
    const list = new SchemaElementList(undefined as any).parse([unknownRaw()] as any);
    const node = list.list()[0] as any;

    expect(node.getItemsCount()).toBe(0);
    expect(node.toObject(true).items).toHaveLength(2);
  });

  test('a node with no identifier is kept too; a non-object is dropped without stopping the parse', () => {
    const noId = { props: { x: 1 }, data: { y: 2 } };
    const list = new SchemaElementList(undefined as any).parse([leaf('a'), null, noId, 42, leaf('z')] as any);

    expect(list.count()).toBe(3);
    expect(JSON.stringify(list.toArray()[1])).toBe(JSON.stringify(noId));
    expect(list.parseErrors).toHaveLength(1);
    expect(list.parseErrors[0].reason).toBe('no-identifier');
  });

  test('parseErrors names what was kept; the next parse resets it', () => {
    const list = new SchemaElementList(undefined as any).parse([leaf('a'), unknownRaw()] as any);

    expect(list.parseErrors.map(e => e.identifier)).toEqual(['from-a-newer-library']);

    list.parse([leaf('a')] as any);

    expect(list.parseErrors).toEqual([]);
  });

  test('logged once per identifier, not once per node or per parse', () => {
    const id = 'logged-once-' + Math.random().toString(36).slice(2);
    const node = () => ({ identifier: id, props: {}, data: {} });
    const list = new SchemaElementList(undefined as any);

    list.parse([node(), node(), node()] as any);
    list.parse([node()] as any);

    const lines = (console.error as any).mock.calls.filter((c: any[]) => String(c[0]).includes(id));

    expect(lines).toHaveLength(1);
  });

  test('the placeholder is inert: no edit options, removable, keeps its saved id', () => {
    const list = new SchemaElementList(undefined as any).parse([unknownRaw(), leaf('b')] as any);
    const node = list.list()[0] as any;

    expect(node.getId()).toBe('keep-this-id');
    expect(node.getEditOptions()).toEqual([]);
    expect(node.getOriginalIdentifier()).toBe('from-a-newer-library');

    list.removeById('keep-this-id');

    expect(list.count()).toBe(1);
  });

  test('without a registered fallback the parse still goes on (the node is skipped, not the rest)', () => {
    registerFallbackBlock(undefined as any);

    const list = new SchemaElementList(undefined as any).parse([leaf('a'), unknownRaw(), leaf('c')] as any);

    expect(list.count()).toBe(2);
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import * as api from '../../../index';
import {
  defineBlock,
  BaseSection,
  BaseElement,
  BaseSchemaElement,
  PageBuilderCore,
  getRegisteredBlock,
  listByCategory,
  createCatalogFilter
} from '../../../index';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import InsertModal from '../../../editor/InsertModal.vue';
import { PromoBanner } from './example/promoBanner';

/**
 * The extension API, as a host sees it: everything here comes from the package entry
 * (`../../../index` is `vue-block-builder`), nothing from `src/core/*`.
 */
describe('public API: the base classes are exported', () => {
  it('BaseSchemaElement, BaseElement and BaseSection are on the package entry', () => {
    expect(typeof BaseSchemaElement).toBe('function');
    expect(typeof BaseElement).toBe('function');
    expect(typeof BaseSection).toBe('function');
    expect(Object.getPrototypeOf(BaseSection)).toBe(BaseElement);
    expect(typeof api.registerVariants).toBe('function');
  });
});

const noop = { render: () => null } as any;

describe('defineBlock: a custom section', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('registers the class under its identifier and category', () => {
    expect(getRegisteredBlock('promo-banner')).toBe(PromoBanner);
    expect(listByCategory('section')).toContain(PromoBanner);
    expect((PromoBanner as any)._canBeInserted).toBe(true);
    expect((PromoBanner as any).getTitle()).toBe('Promo banner');
  });

  it('is parsed from page JSON and written back unchanged', () => {
    const builder = new PageBuilderCore();

    builder.parse([{ identifier: 'promo-banner', data: { main: { title: { en: 'Hi' } } } }] as any);

    const out = builder.toArray() as any[];

    expect(out[0].identifier).toBe('promo-banner');
    expect(out[0].data.main.title).toEqual({ en: 'Hi' });
    // Defaults fill in what the page did not say.
    expect(out[0].data.main.tone).toBe('info');
  });

  it('appears in the insert catalog (Sections tab of the insert modal)', () => {
    const tabs = (InsertModal as any).methods.getTabs.call({
      pageBuilderStore: { insertModal: { types: ['sections'], atRoot: true } },
      catalog: () => true,
      isOffered: () => true,
      t: (k: string) => k
    });
    const ids = tabs.flatMap((tab: any) => tab.items.map((cls: any) => cls.getIdentifier()));

    expect(ids).toContain('promo-banner');
    expect(ids).toContain('hero');
  });

  it('edits through its option fields: the sidebar schema holds them and a saved value lands in data.main', () => {
    const builder = new PageBuilderCore();

    builder.parse([{ identifier: 'promo-banner' }] as any);

    const element = builder.list()[0] as any;
    const tabs = element.getEditOptions()[0].items;
    const mainKeys = tabs.find((t: any) => t.key === 'main').inputs.map((i: any) => i.key);

    // The block's own fields (EFI objects, as declared) next to the section's common ones.
    expect(mainKeys).toEqual(expect.arrayContaining(['title', 'tone', 'button-text', 'button-url', 'size']));

    // What ElementSidebar does on a change: saveComponentData(null, payload) on the selection.
    const store = usePageBuilderStore();

    store.selected = { id: element.getId(), element, vue: null } as any;
    store.saveComponentData(null as any, { main: { title: { en: 'Autumn sale' }, tone: 'warning' } });

    expect(element.getData('main.title.en')).toBe('Autumn sale');
    expect(element.getData('main.tone')).toBe('warning');
    // ...and it survives the round trip to the saved page.
    expect((builder.toArray() as any)[0].data.main.tone).toBe('warning');
  });
});

describe('defineBlock: declaration', () => {
  it('a fields function receives the translator and the element', () => {
    const Cls: any = defineBlock({
      identifier: 'fields-fn-block',
      title: t => t('page-builder.editor.sections'),
      fields: ({ t, element }) => [{ type: 'text', key: 'x', label: `${typeof t}:${typeof element.getId}` }],
      render: { native: noop },
      register: false
    });
    const el = new Cls();

    expect((el.getEditOptionsMainTab() as any[]).some(i => i.label === 'function:function')).toBe(true);
    expect(typeof Cls.getTitle()).toBe('string');
    expect(getRegisteredBlock('fields-fn-block')).toBeUndefined();
  });

  it('rejects a declaration without an identifier, a render, or a native template in a render map', () => {
    expect(() => defineBlock({ identifier: '', title: 'x', render: {} as any })).toThrow(/identifier/);
    expect(() => defineBlock({ identifier: 'no-render', title: 'x' } as any)).toThrow(/render/);
    expect(() =>
      defineBlock({ identifier: 'no-native', title: 'x', render: { 'tailwind-vue3': noop } as any })
    ).toThrow(/native/);
  });
});

describe('defineBlock: elements and blocks', () => {
  it('an element is a leaf that lists its own fields as the Main tab', () => {
    const Cls: any = defineBlock({
      identifier: 'x-note',
      category: 'element',
      title: 'Note',
      fields: [{ type: 'text', key: 'text', label: 'Text' }],
      defaultData: { text: 'hello' },
      render: noop
    });

    expect(listByCategory('element')).toContain(Cls);
    expect(Object.getPrototypeOf(Cls)).toBe(BaseElement);
    expect((new Cls().getEditOptionsMainTab() as any[]).map(i => i.key)).toEqual(['text']);
    expect(new Cls().getData('main.text')).toBe('hello');
  });

  it('a block is not offered on its own and can limit its parent', () => {
    const Cls: any = defineBlock({
      identifier: 'x-item',
      category: 'block',
      title: 'Item',
      canBeInsertedInto: parent => parent.getIdentifier() === 'x-list',
      render: noop
    });

    expect(Cls._canBeInserted).toBe(false);
    expect(new Cls().canBeInsertedInto({ getIdentifier: () => 'x-list' } as any)).toBe(true);
    expect(new Cls().canBeInsertedInto({ getIdentifier: () => 'hero' } as any)).toBe(false);
  });
});

describe('per-editor insert catalog (allowedBlocks / hiddenBlocks)', () => {
  const idsFor = (catalog: (id: string) => boolean): string[] =>
    (InsertModal as any).methods.getTabs
      .call({
        pageBuilderStore: { insertModal: { types: ['sections', 'elements', 'blocks'], atRoot: true } },
        catalog,
        isOffered: (cls: any) => catalog(cls.getIdentifier()),
        t: (k: string) => k
      })
      .flatMap((tab: any) => tab.items.map((cls: any) => cls.getIdentifier()));

  it('createCatalogFilter: no lists offers everything, allowed narrows, hidden removes', () => {
    expect(createCatalogFilter(() => ({}))('hero')).toBe(true);
    expect(createCatalogFilter(() => ({ allowedBlocks: ['hero'] }))('cta')).toBe(false);
    expect(createCatalogFilter(() => ({ allowedBlocks: ['hero'] }))('hero')).toBe(true);
    expect(createCatalogFilter(() => ({ hiddenBlocks: ['hero'] }))('hero')).toBe(false);
    expect(createCatalogFilter(() => ({ allowedBlocks: ['hero'], hiddenBlocks: ['hero'] }))('hero')).toBe(false);
  });

  it('allowedBlocks limits the insert modal to the listed blocks', () => {
    expect(idsFor(createCatalogFilter(() => ({ allowedBlocks: ['promo-banner', 'hero'] }))).sort()).toEqual([
      'hero',
      'promo-banner'
    ]);
    expect(idsFor(createCatalogFilter(() => ({ allowedBlocks: ['promo-banner'] })))).toEqual(['promo-banner']);
  });

  it('hiddenBlocks removes a built-in and leaves the rest', () => {
    const ids = idsFor(createCatalogFilter(() => ({ hiddenBlocks: ['hero'] })));

    expect(ids).not.toContain('hero');
    expect(ids).toContain('cta');
    expect(ids).toContain('promo-banner');
  });
});

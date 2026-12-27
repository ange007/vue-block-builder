/**
 * Stage 6 of vbb-ux-locked-composed-sections-cannot-grow: the editor surfaces
 * for free content slots — the InsertModal's Elements tab and the LayerNode
 * tree's mutation actions.
 *
 * Composed sections (Hero/Cta/Card) lock manual child insertion, but their
 * declared free content slots must stay usable:
 *  - InsertModal keeps the Elements tab for such a parent, filtered to exactly
 *    the leaf elements the free slots accept, and inserting targets the parent;
 *  - LayerNode lets free-slot children (no fixed section role) be deleted and
 *    duplicated, keeps fixed role children locked, and lets a parent with free
 *    slots open the insert modal.
 *
 * The component options objects are exercised directly (as OptionsModal.spec.ts
 * does) so no jsdom mounting, UI adapter or pinia installation is needed; the
 * real Hero/Cta/Card/element classes drive every role/free-slot decision.
 */
import { describe, test, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import PageBuilder from '../../../core/PageBuilder';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import Hero from '../../../sections/Hero';
import Cta from '../../../sections/Cta';
import Card from '../../../blocks/Card';
import Section from '../../../sections/Section';
import Header from '../../../elements/Header';
import Text from '../../../elements/Text';
import Image from '../../../elements/Image';
import Video from '../../../elements/Video';
import Raw from '../../../elements/Raw';
import Button from '../../../elements/Button';
import Badge from '../../../elements/Badge';
import Column from '../../../elements/Column';
import InsertModalDef from '../../../editor/InsertModal.vue';
import LayerNodeDef from '../../../editor/LayerNode.vue';

beforeEach(() => {
  clearRegistry();
  registerPlugin({
    name: 'test-elements',
    elements: [Header, Text, Image, Video, Raw, Button, Badge, Column] as any
  });
  registerPlugin({
    name: 'test-sections',
    sections: [Hero, Cta, Section] as any,
    blocks: [Card] as any
  });
  setActivePinia(createPinia());
});

/** Build a real page tree and return the Hero with its parsed children. */
function buildPageWithHero(): { builder: PageBuilder; hero: any; roleChild: any; freeChild: any } {
  const builder = new PageBuilder();

  builder.parse([
    {
      identifier: 'hero',
      id: 'hero-1',
      items: [
        { identifier: 'header', id: 'hdr-1', props: { role: 'title' } },
        { identifier: 'button', id: 'btn-role', props: { role: 'button-primary' } },
        { identifier: 'text', id: 'txt-free' }
      ]
    }
  ]);

  const hero = builder.list()[0];
  const items = hero.getItems().list();

  return {
    builder,
    hero,
    roleChild: items.find((i: any) => i.getId() === 'btn-role'),
    freeChild: items.find((i: any) => i.getId() === 'txt-free')
  };
}

/** A `this` context for InsertModal methods (direct-call, no mounting). */
function insertModalCtx(builder: PageBuilder, selectedId: string | null, atRoot = false) {
  const store = usePageBuilderStore();

  store.insertModal = { isShow: true, types: ['elements', 'blocks', 'sections'], atRoot, atIndex: null };

  if (selectedId) {
    store.$patch({ isSelected: true, selected: { id: selectedId, element: null, vue: null } });
  }

  const methods = (InsertModalDef as any).methods;
  const ctx: any = {
    pageStructure: builder.items(),
    pageBuilderStore: store,
    search: '',
    activeCategory: 'all',
    t: (key: string) => key
  };

  for (const [name, fn] of Object.entries(methods)) {
    ctx[name] = (fn as any).bind(ctx);
  }

  return ctx;
}

/** A `this` context for LayerNode computed flags, given a node-like object. */
function layerNodeCtx(node: any) {
  const store = usePageBuilderStore();
  const computed = (LayerNodeDef as any).computed;
  const ctx: any = {
    node,
    pageBuilderStore: store
  };

  for (const [name, getter] of Object.entries(computed)) {
    Object.defineProperty(ctx, name, {
      get() {
        return (getter as any).call(ctx);
      },
      configurable: true
    });
  }

  return ctx;
}

function nodeFor(element: any) {
  return {
    id: element.getId(),
    title: element.getIdentifier(),
    identifier: element.getIdentifier(),
    role: element.getProp?.('role'),
    element,
    children: []
  };
}

describe('InsertModal — Elements tab for free-slot parents', () => {
  test('parent with free content slots exposes the Elements tab filtered to accepted leaf elements', () => {
    const { builder, hero } = buildPageWithHero();
    const ctx = insertModalCtx(builder, hero.getId());

    const tabs = ctx.getTabs();
    const elementsTab = tabs.find((t: any) => t.key === 'elements');

    expect(elementsTab).toBeDefined();

    const ids = elementsTab.items.map((cls: any) => cls.getIdentifier());

    // Exactly the leaf elements Hero's free slot accepts — no Column/Badge/Header.
    expect(ids.sort()).toEqual(['button', 'image', 'raw', 'text', 'video']);
  });

  test('parent without free slots (locked, none declared) gets no tabs at all', () => {
    const builder = new PageBuilder();

    builder.parse([
      { identifier: 'cta', id: 'cta-1', items: [{ identifier: 'header', id: 'h', props: { role: 'title' } }] }
    ]);

    // Force the Cta instance to declare no free slots, simulating a locked
    // section without any free content slot.
    const cta: any = builder.list()[0];

    cta.getFreeContentSlots = () => [];

    const ctx = insertModalCtx(builder, cta.getId());

    expect(ctx.getTabs()).toEqual([]);
  });

  test('free-form parent (Section) keeps the normal parent-filtered Elements tab', () => {
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'section', id: 'sec-1', items: [{ identifier: 'column', id: 'col-1' }] }]);

    const section = builder.list()[0];
    const ctx = insertModalCtx(builder, section.getId());
    const tabs = ctx.getTabs();
    const elementsTab = tabs.find((t: any) => t.key === 'elements');

    expect(elementsTab).toBeDefined();
    // Column accepts insertion, Button does too (column parent), etc. — just
    // assert the tab is present and non-empty, not the locked-slot subset.
    expect(elementsTab.items.length).toBeGreaterThan(0);
  });

  test('inserting an accepted element targets the locked parent (appended to its items)', () => {
    const { builder, hero } = buildPageWithHero();
    const ctx = insertModalCtx(builder, hero.getId());
    const before = hero.getItems().count();

    ctx.addElement(Button);

    expect(hero.getItems().count()).toBe(before + 1);
    const added = hero.getItems().list()[hero.getItems().count() - 1];

    expect(added.getIdentifier()).toBe('button');
    expect(builder.list()[0].getId()).toBe('hero-1');
    expect(usePageBuilderStore().insertModal.isShow).toBe(false);
  });

  test('inserting an element the free slot does not accept is rejected', () => {
    const { builder, hero } = buildPageWithHero();
    const ctx = insertModalCtx(builder, hero.getId());
    const before = hero.getItems().count();

    // Column is a leaf-ish element but NOT in Hero's free slot list, and
    // Column.canBeInsertedInto(hero) is false.
    ctx.addElement(Column);

    expect(hero.getItems().count()).toBe(before);
  });

  test('root insertion (atRoot) is unaffected by selection/free slots', () => {
    const { builder } = buildPageWithHero();
    const ctx = insertModalCtx(builder, null, true);
    const before = builder.items().count();

    ctx.addElement(Button);

    expect(builder.items().count()).toBe(before + 1);
  });
});

describe('LayerNode — action permissions for role vs free-slot children', () => {
  test('role child of a locked composed section cannot be removed or duplicated', () => {
    const { roleChild } = buildPageWithHero();
    const ctx = layerNodeCtx(nodeFor(roleChild));

    expect(roleChild.getProp('role')).toBe('button-primary');
    expect(ctx.canRemove).toBe(false);
    expect(ctx.canDuplicate).toBe(false);
  });

  test('free-slot child (no role) of a locked composed section can be removed and duplicated', () => {
    const { freeChild } = buildPageWithHero();
    const ctx = layerNodeCtx(nodeFor(freeChild));

    expect(freeChild.getProp('role')).toBeUndefined();
    expect(ctx.canRemove).toBe(true);
    expect(ctx.canDuplicate).toBe(true);
  });

  test('child of a free-form parent (Section) can be removed and duplicated', () => {
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'section', id: 'sec-1', items: [{ identifier: 'text', id: 't-1' }] }]);

    const child = builder.list()[0].getItems().list()[0];
    const ctx = layerNodeCtx(nodeFor(child));

    expect(ctx.canRemove).toBe(true);
    expect(ctx.canDuplicate).toBe(true);
  });

  test('root section (no parent) can be removed', () => {
    const { hero } = buildPageWithHero();
    const ctx = layerNodeCtx(nodeFor(hero));

    expect(ctx.canRemove).toBe(true);
  });

  test('parent with free content slots can open the insert modal', () => {
    const { hero } = buildPageWithHero();
    const ctx = layerNodeCtx(nodeFor(hero));

    expect(ctx.canOpenInsertModal).toBe(true);
  });

  test('locked parent without free slots cannot open the insert modal', () => {
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'hero', id: 'hero-1', items: [] }]);

    const hero: any = builder.list()[0];

    hero.getFreeContentSlots = () => [];

    const ctx = layerNodeCtx(nodeFor(hero));

    expect(ctx.canOpenInsertModal).toBe(false);
  });

  test('free-form parent (Section) can open the insert modal', () => {
    const builder = new PageBuilder();

    builder.parse([{ identifier: 'section', id: 'sec-1', items: [] }]);

    const ctx = layerNodeCtx(nodeFor(builder.list()[0]));

    expect(ctx.canOpenInsertModal).toBe(true);
  });

  test('onAddChild selects the node and opens the elements-only insert modal at child level', () => {
    const { hero } = buildPageWithHero();
    const store = usePageBuilderStore();
    const ctx = layerNodeCtx(nodeFor(hero));
    const methods = (LayerNodeDef as any).methods;

    ctx.selectThis = methods.selectThis.bind(ctx);
    ctx.onAddChild = methods.onAddChild.bind(ctx);
    ctx.onAddChild();

    expect(store.selected.id).toBe(hero.getId());
    expect(store.insertModal.isShow).toBe(true);
    expect(store.insertModal.types).toEqual(['elements']);
    expect(store.insertModal.atRoot).toBe(false);
  });
});

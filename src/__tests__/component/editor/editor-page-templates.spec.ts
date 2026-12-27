// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { loadVue3Stack } from '../vue3Stack';

/**
 * Page templates in the editor (docs/page-builder/host-api.md): the picker of an empty page, the toolbar's
 * "Start from template", and what applying one writes (a copy with new ids, one undo step).
 */
const hostTemplate = () => ({
  id: 'promo',
  name: 'Promo page',
  schema: [
    {
      identifier: 'section',
      id: 'tpl-section',
      items: [
        {
          identifier: 'column',
          id: 'tpl-column',
          props: { size: 12 },
          items: [{ identifier: 'text', id: 'tpl-text', data: { main: { text: 'From the template' } } }]
        }
      ]
    }
  ]
});

// The first mount loads the editor and its async templates: slow under a full parallel run.
vi.setConfig({ testTimeout: 30000 });

let wrapper: ReturnType<typeof mount> | undefined;

const mountEditor = async (schema: unknown[], props: Record<string, unknown> = {}) => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);
  const pb = ref<any>(null);
  const Host = defineComponent({
    render: () =>
      h(PageBuilder as any, {
        ref: pb,
        mode: 'edit',
        schema,
        pageKey: 'page-templates-spec',
        pageTemplates: [hostTemplate()],
        ...props
      })
  });

  wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: stack.plugins, components: stack.components, mocks: stack.mocks } as any
  });
  await flushPromises();

  return pb;
};

const query = (selector: string): HTMLElement | null => document.body.querySelector(selector);
const queryAll = (selector: string): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>(selector)];
const cardIds = (): string[] => queryAll('.pb-template-card').map(card => card.dataset.pbTemplate ?? '');
const idsOf = (nodes: any[]): string[] => nodes.flatMap(node => [node.id, ...idsOf(node.items ?? [])]);

const openToolbarTemplates = async () => {
  query('.pb-toolbar-more-group button')!.click();
  await flushPromises();
  query('[data-test="pb-more-templates"]')!.click();
  await vi.waitFor(() => expect(queryAll('.pb-template-card').length).toBeGreaterThan(0));
};

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
  window.localStorage.clear();
});

describe('the template picker of an empty page', () => {
  it('lists the built-in templates and the host templates', async () => {
    await mountEditor([]);

    expect(cardIds()).toEqual(['builtin-landing', 'builtin-pricing', 'builtin-about', 'builtin-contacts', 'promo']);
    expect(query('[data-pb-template="builtin-landing"]')?.textContent).toContain('Landing page');
    expect(query('[data-pb-template="promo"]')?.textContent).toContain('Promo page');
  });

  it('applies the chosen template as a copy with new ids, in one undo step', async () => {
    const pb = await mountEditor([]);

    query('[data-pb-template="promo"]')!.click();
    await flushPromises();

    const page = pb.value.getPage();

    expect(page).toHaveLength(1);
    expect(page[0].items[0].items[0].data.main.text).toBe('From the template');
    expect(idsOf(page)).toHaveLength(3);
    expect(idsOf(page)).not.toContain('tpl-section');
    expect(idsOf(page)).not.toContain('tpl-column');
    expect(idsOf(page)).not.toContain('tpl-text');
    expect(query('.pb-template-picker')).toBeNull();

    pb.value.undo();
    await flushPromises();

    expect(pb.value.getPage()).toEqual([]);
  });

  it('gives two applications of the same template different ids', async () => {
    const pb = await mountEditor([]);

    query('[data-pb-template="promo"]')!.click();
    await flushPromises();

    const first = idsOf(pb.value.getPage());

    pb.value.undo();
    await flushPromises();
    query('[data-pb-template="promo"]')!.click();
    await flushPromises();

    expect(idsOf(pb.value.getPage()).filter(id => first.includes(id))).toEqual([]);
  });

  it('builds the built-in landing page out of registered sections', async () => {
    const pb = await mountEditor([]);

    query('[data-pb-template="builtin-landing"]')!.click();
    await flushPromises();

    expect(pb.value.getPage().map((node: any) => node.identifier)).toEqual(['hero', 'features', 'steps', 'faq', 'cta']);
  });

  it('goes away when dismissed, and the page stays empty', async () => {
    const pb = await mountEditor([]);

    query('[data-test="pb-template-dismiss"]')!.click();
    await flushPromises();

    expect(query('.pb-template-picker')).toBeNull();
    expect(pb.value.getPage()).toEqual([]);
  });

  it('is not offered on a page that has content', async () => {
    await mountEditor([{ identifier: 'text', id: 't1', data: { main: { text: 'Hello' } } }]);

    expect(query('.pb-template-picker')).toBeNull();
  });

  it.each([
    ['cannot insert', { canInsert: false }],
    ['is read-only', { readonly: true }]
  ])('is not offered to an editor that %s', async (_label, permissions) => {
    await mountEditor([], { permissions });

    expect(query('.pb-template-picker')).toBeNull();
  });
});

describe('"Start from template" in the toolbar menu', () => {
  const content = () => [{ identifier: 'text', id: 't1', data: { main: { text: 'Hello' } } }];

  it('asks before it replaces a page that has content, and keeping leaves the page as it is', async () => {
    const pb = await mountEditor(content());

    await openToolbarTemplates();
    query('[data-pb-template="promo"]')!.click();
    await vi.waitFor(() => expect(query('[data-test="pb-template-confirm"]')).not.toBeNull());

    expect(pb.value.getPage()[0].id).toBe('t1');

    query('[data-test="pb-template-keep"]')!.click();
    await flushPromises();

    expect(pb.value.getPage().map((node: any) => node.id)).toEqual(['t1']);
  });

  it('replaces the page once confirmed, and undo brings the old page back', async () => {
    const pb = await mountEditor(content());

    await openToolbarTemplates();
    query('[data-pb-template="promo"]')!.click();
    await vi.waitFor(() => expect(query('[data-test="pb-template-replace"]')).not.toBeNull());
    query('[data-test="pb-template-replace"]')!.click();
    await flushPromises();

    expect(pb.value.getPage().map((node: any) => node.identifier)).toEqual(['section']);
    expect(pb.value.isDirty()).toBe(true);

    pb.value.undo();
    await flushPromises();

    expect(pb.value.getPage().map((node: any) => node.id)).toEqual(['t1']);
  });

  it('is not in the menu of an editor that cannot insert', async () => {
    await mountEditor(content(), { permissions: { canInsert: false } });
    query('.pb-toolbar-more-group button')!.click();
    await flushPromises();

    expect(query('[data-test="pb-more-templates"]')).toBeNull();
  });

  it('is not in the menu of an editor that cannot remove, when the page has content', async () => {
    await mountEditor(content(), { permissions: { canRemove: false } });
    query('.pb-toolbar-more-group button')!.click();
    await flushPromises();

    expect(query('[data-test="pb-more-templates"]')).toBeNull();
  });
});

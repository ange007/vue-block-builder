// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, ref } from 'vue';

import { PageBuilder } from '../../../index';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { loadVue3Stack } from '../vue3Stack';

/**
 * Global sections in the editor (docs/page-builder/host-api.md): a reference shows the global read-only with a
 * badge, "Edit globally" and "Detach" act through the host hooks and the store (one undo step each), "Save as
 * global section" replaces a section by a reference, the add-section modal lists the host's globals.
 */
const text = (id: string, value: string) => ({ identifier: 'text', id, data: { main: { text: value } } });
const reference = (id: string, ref: string) => ({ identifier: 'global-section', id, data: { main: { ref } } });
const footerNodes = () => [
  {
    identifier: 'section',
    id: 'g-sec',
    items: [{ identifier: 'column', id: 'g-col', props: { size: 12 }, items: [text('g-text', 'Global footer text')] }]
  }
];
const globalSections = () => ({ footer: footerNodes() });
const globalSectionList = [{ key: 'footer', name: 'Site footer' }];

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
        pageKey: 'global-sections-spec',
        globalSections: globalSections(),
        globalSectionList,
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
const identifiers = (page: any[]): string[] => page.map(node => node.identifier);

const whenDrawn = (selector: string) => vi.waitFor(() => expect(query(selector)).not.toBeNull());

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
  window.localStorage.clear();
});

beforeEach(() => window.localStorage.clear());

describe('a global section reference in the editor', () => {
  it('shows the global read-only, with a "Global: <name>" badge and without chrome of its own on the blocks', async () => {
    await mountEditor([text('t1', 'Intro'), reference('r1', 'footer')]);
    await vi.waitFor(() => expect(query('.pb-global-section__content')?.textContent).toContain('Global footer text'));

    expect(query('[data-test="pb-global-badge"]')?.textContent?.trim()).toBe('Global: Site footer');
    expect(queryAll('.pb-global-section__content .pb-base-element')).toHaveLength(0);
  });

  it('selecting a block inside the global selects the reference, never a block of the global', async () => {
    const pb = await mountEditor([reference('r1', 'footer')]);

    await whenDrawn('.pb-global-section__content');
    query('.pb-global-section__content')!.click();
    await flushPromises();

    expect(pb.value.getSelected()?.id).toBe('r1');
  });

  it('shows a placeholder naming the key when the global is not supplied', async () => {
    await mountEditor([reference('r1', 'gone')], { globalSections: {} });
    await whenDrawn('[data-test="pb-global-missing"]');

    expect(query('[data-test="pb-global-missing"]')?.textContent).toContain("Global section 'gone' not found");
    expect(query('[data-test="pb-global-edit"]')).toBeNull();
    expect(query('[data-test="pb-global-detach"]')).toBeNull();
  });

  it('"Edit globally" hands the key to the host', async () => {
    const onEditGlobalSection = vi.fn();

    await mountEditor([reference('r1', 'footer')], { onEditGlobalSection });
    await whenDrawn('[data-test="pb-global-edit"]');
    query('[data-test="pb-global-edit"]')!.click();

    expect(onEditGlobalSection).toHaveBeenCalledTimes(1);
    expect(onEditGlobalSection).toHaveBeenCalledWith('footer');
  });

  it('has no "Edit globally" without a host hook', async () => {
    await mountEditor([reference('r1', 'footer')]);
    await whenDrawn('[data-test="pb-global-detach"]');

    expect(query('[data-test="pb-global-edit"]')).toBeNull();
  });

  it('"Detach" puts a copy of the global with new ids in its place, and undo brings the reference back', async () => {
    const pb = await mountEditor([text('t1', 'Intro'), reference('r1', 'footer')]);

    await whenDrawn('[data-test="pb-global-detach"]');
    query('[data-test="pb-global-detach"]')!.click();
    await flushPromises();

    const page = pb.value.getPage();

    expect(identifiers(page)).toEqual(['text', 'section']);
    expect(page[1].id).not.toBe('g-sec');
    expect(page[1].items[0].id).not.toBe('g-col');
    expect(page[1].items[0].items[0].id).not.toBe('g-text');
    expect(page[1].items[0].items[0].data.main.text).toBe('Global footer text');
    expect(pb.value.isDirty()).toBe(true);

    pb.value.undo();
    await flushPromises();

    expect(identifiers(pb.value.getPage())).toEqual(['text', 'global-section']);
    expect(pb.value.getPage()[1].data.main.ref).toBe('footer');
  });

  it('cannot be detached by a viewer, and nothing changes', async () => {
    const pb = await mountEditor([reference('r1', 'footer')], { permissions: { canRemove: false } });

    await whenDrawn('.pb-global-section__bar');

    expect(query('[data-test="pb-global-detach"]')).toBeNull();
    expect(identifiers(pb.value.getPage())).toEqual(['global-section']);
  });
});

describe('Save as global section', () => {
  const sectionPage = () => [
    {
      identifier: 'section',
      id: 's1',
      items: [{ identifier: 'column', id: 'c1', props: { size: 12 }, items: [text('t1', 'Shared text')] }]
    },
    text('t2', 'Other')
  ];

  const open = async (pb: any) => {
    pb.value.select('s1');
    await whenDrawn('[data-test="pb-save-as-global"]');
    query('[data-test="pb-save-as-global"]')!.click();
    await whenDrawn('[data-test="pb-global-save-name"]');
  };

  const confirmWith = async (name: string) => {
    const input = query('[data-test="pb-global-save-name"]') as HTMLInputElement;

    input.value = name;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    // The insert modal has a footer too: the button is the one of the modal that holds the name field.
    input.closest('.modal')!.querySelector<HTMLElement>('.modal-footer .btn-primary')!.click();
    await flushPromises();
  };

  it('hands the section to the host and replaces it with a reference to the key it answers, as one undo step', async () => {
    const onSaveGlobalSection = vi.fn().mockResolvedValue('site-banner');
    const pb = await mountEditor(sectionPage(), { onSaveGlobalSection });

    await open(pb);
    await confirmWith('Site banner');
    await vi.waitFor(() => expect(identifiers(pb.value.getPage())).toEqual(['global-section', 'text']));

    const payload = onSaveGlobalSection.mock.calls[0][0];

    expect(payload.name).toBe('Site banner');
    expect(payload.nodes).toHaveLength(1);
    expect(payload.nodes[0].identifier).toBe('section');
    expect(payload.nodes[0].items[0].items[0].data.main.text).toBe('Shared text');
    expect(pb.value.getPage()[0].data.main.ref).toBe('site-banner');

    pb.value.undo();
    await flushPromises();

    expect(identifiers(pb.value.getPage())).toEqual(['section', 'text']);
  });

  it('keeps the section and shows the error when the host fails to store it', async () => {
    const onSaveGlobalSection = vi.fn().mockRejectedValue(new Error('Server said no'));
    const pb = await mountEditor(sectionPage(), { onSaveGlobalSection });

    await open(pb);
    await confirmWith('Site banner');
    await whenDrawn('[data-test="pb-global-save-error"]');

    expect(query('[data-test="pb-global-save-error"]')?.textContent).toContain('Server said no');
    expect(identifiers(pb.value.getPage())).toEqual(['section', 'text']);
  });

  it('is not offered without a host hook, nor for a block that is not a section', async () => {
    const withoutHook = await mountEditor(sectionPage());

    withoutHook.value.select('s1');
    await flushPromises();

    expect(query('[data-test="pb-save-as-global"]')).toBeNull();

    wrapper?.unmount();
    document.body.innerHTML = '';

    const pb = await mountEditor(sectionPage(), { onSaveGlobalSection: vi.fn() });

    pb.value.select('c1');
    await flushPromises();

    expect(query('[data-test="pb-save-as-global"]')).toBeNull();
  });

  it('is refused for a read-only editor, and nothing is sent to the host', async () => {
    const onSaveGlobalSection = vi.fn();
    const pb = await mountEditor(sectionPage(), { onSaveGlobalSection, permissions: { readonly: true } });

    pb.value.select('s1');
    await flushPromises();

    expect(query('[data-test="pb-save-as-global"]')).toBeNull();
    expect(onSaveGlobalSection).not.toHaveBeenCalled();
  });
});

describe('the add-section modal and global sections', () => {
  const openModal = async (index: number) => {
    usePageBuilderStore().showAddModal(['sections'], { atRoot: true, atIndex: index });
    await flushPromises();
    await vi.waitFor(() => expect(queryAll('.pb-insert-tabs .nav-link').length).toBeGreaterThan(0));
  };

  it('has a "Global sections" group that inserts a reference at the chosen position, as one undo step', async () => {
    const pb = await mountEditor([text('t1', 'A'), text('t2', 'B')]);

    await openModal(1);

    const tab = queryAll('.pb-insert-tabs .nav-link').find(link => link.textContent?.trim() === 'Global sections');

    expect(tab).toBeDefined();
    tab!.click();
    await vi.waitFor(() => expect(query('.pb-insert-card[data-pb-id="global:footer"]')).not.toBeNull());
    expect(query('.pb-insert-card[data-pb-id="global:footer"]')?.textContent).toContain('Site footer');

    query('.pb-insert-card[data-pb-id="global:footer"]')!.click();
    await flushPromises();

    const page = pb.value.getPage();

    expect(identifiers(page)).toEqual(['text', 'global-section', 'text']);
    expect(page[1].data.main.ref).toBe('footer');

    pb.value.undo();
    await flushPromises();

    expect(identifiers(pb.value.getPage())).toEqual(['text', 'text']);
  });

  it('has no such group when the host lists no global sections', async () => {
    await mountEditor([], { globalSectionList: [] });
    await openModal(0);

    expect(queryAll('.pb-insert-tabs .nav-link').map(link => link.textContent?.trim())).not.toContain(
      'Global sections'
    );
  });
});

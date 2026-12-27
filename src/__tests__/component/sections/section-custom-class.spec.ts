// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import * as bvn from 'bootstrap-vue-next';
import Render from '../../../views/Render.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const ADAPTERS = ['bootstrap-vue3', 'native', 'tailwind-vue3'] as const;
// A heading child carries its own custom.class (a different element); the section's must not leak into it or repeat.
const section = (identifier: string, customClass: string) => ({
  identifier,
  data: { main: { title: 'Hello' }, custom: { class: customClass } }
});

// The host registers bootstrap-vue-next; the bootstrap adapter draws its containers with it.
const bootstrapComponents = Object.fromEntries(
  Object.entries(bvn).filter(([name, value]) => /^B[A-Z]/.test(name) && value && typeof value === 'object')
) as Record<string, any>;

let page: VueWrapper | null = null;

afterEach(() => {
  page?.unmount();
  page = null;
  document.body.innerHTML = '';
});

async function render(adapter: string, schema: unknown[], editor = false): Promise<HTMLElement> {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(editor);
  page = mount(Render, {
    attachTo: document.body,
    global: {
      plugins: [pinia],
      components: bootstrapComponents,
      mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } }
    },
    props: { adapter, schema }
  } as any);
  await vi.waitFor(() => expect(page!.element.querySelector('section')).not.toBeNull());

  return page.element as HTMLElement;
}

const classesOf = (el: Element | null): string[] => (el?.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

describe('a section custom class', () => {
  it.each(ADAPTERS.flatMap(adapter => ['hero', 'faq', 'cta'].map(id => [adapter, id] as const)))(
    'lands on the root element of the %s render of %s',
    async (adapter, identifier) => {
      const root = await render(adapter, [section(identifier, 'my-band promo')]);
      const el = root.querySelector('section');

      expect(el, 'the section element is drawn').not.toBeNull();
      expect(classesOf(el)).toEqual(expect.arrayContaining(['my-band', 'promo']));
      expect(classesOf(el).filter(c => c === 'my-band')).toHaveLength(1);
    }
  );

  it('does not reach the section heading', async () => {
    const root = await render('native', [section('hero', 'my-band')]);

    expect(root.querySelectorAll('.my-band')).toHaveLength(1);
  });

  it('is reduced to safe class tokens, so no attribute can be injected', async () => {
    const root = await render('native', [section('hero', 'ok " onclick="boom()" <b> good')]);
    const el = root.querySelector('section')!;

    expect(classesOf(el)).toEqual(expect.arrayContaining(['ok', 'good']));
    expect(el.hasAttribute('onclick')).toBe(false);
    expect(el.getAttribute('class')).not.toMatch(/[<>"=()]/);
  });

  it('is also on the wrapper the editor draws around the section', async () => {
    const root = await render('native', [section('hero', 'my-band')], true);

    expect(root.querySelector('.pb-base-element.my-band')).not.toBeNull();
  });
});

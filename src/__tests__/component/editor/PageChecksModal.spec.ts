// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import PageChecksModal from '../../../editor/PageChecksModal.vue';
import PageBuilder from '../../../core/PageBuilder';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import enMessages from '../../../locales/en.json';
import ukMessages from '../../../locales/uk.json';
import '../../../elements';
import '../../../sections';

const flat = (obj: Record<string, unknown>, prefix = ''): Record<string, string> =>
  Object.entries(obj).reduce(
    (acc, [k, v]) => {
      const key = prefix ? `${prefix}.${k}` : k;

      return v && typeof v === 'object'
        ? Object.assign(acc, flat(v as Record<string, unknown>, key))
        : Object.assign(acc, { [key]: String(v) });
    },
    {} as Record<string, string>
  );
const translator = (table: Record<string, string>) => (key: string, params?: Record<string, unknown>) =>
  Object.entries(params ?? {}).reduce((text, [k, v]) => text.split(`{${k}}`).join(String(v)), table[key] ?? key);

const SCHEMA = [
  { identifier: 'section', id: 'sec-a', meta: { name: 'Hero band' }, items: [] },
  {
    identifier: 'section',
    id: 'sec-b',
    items: [
      {
        identifier: 'column',
        id: 'col-1',
        items: [{ identifier: 'image', id: 'img-1', data: { main: { src: '/a.jpg' } } }]
      }
    ]
  }
];

function mountModal(locale: 'en' | 'uk' = 'en'): {
  wrapper: VueWrapper;
  store: ReturnType<typeof usePageBuilderStore>;
} {
  const pinia = createPinia();

  setActivePinia(pinia);

  const store = usePageBuilderStore();
  const builder = new PageBuilder();

  builder.parse(SCHEMA);
  store.bindBuilder(builder, null);
  store.showPageChecksModal();

  const wrapper = mount(PageChecksModal as any, {
    attachTo: document.body,
    global: {
      plugins: [pinia],
      mocks: { $t: translator(flat((locale === 'en' ? enMessages : ukMessages) as Record<string, unknown>)) }
    }
  });

  return { wrapper, store };
}

const rows = (): HTMLElement[] => Array.from(document.body.querySelectorAll<HTMLElement>('.pb-page-checks__target'));

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('PageChecksModal', () => {
  it('lists each finding with the section it is in', async () => {
    mountModal();
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(0));

    const alt = rows().find(row => row.dataset.code === 'image-missing-alt');

    expect(alt?.textContent).toContain('no alternative text');
    expect(document.body.textContent).toContain('Section: section');
  });

  it('clicking a finding selects the element it is about and closes the list', async () => {
    const { store } = mountModal();

    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(0));
    rows()
      .find(row => row.dataset.code === 'image-missing-alt')!
      .click();

    expect(store.selected?.id).toBe('img-1');
    expect(store.pageChecksModal.isShow).toBe(false);
  });

  it('a finding with no element of its own selects its section', async () => {
    const { store } = mountModal();

    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(0));
    rows()
      .find(row => row.dataset.code === 'heading-missing-h1')!
      .click();

    expect(store.selected?.id).toBe('sec-a');
  });

  it('is written in Ukrainian for the uk locale', async () => {
    mountModal('uk');
    await vi.waitFor(() => expect(rows().length).toBeGreaterThan(0));

    expect(document.body.textContent).toContain('Зображення без альтернативного тексту');
    expect(document.body.textContent).not.toContain('page-builder.editor.page-checks');
  });
});

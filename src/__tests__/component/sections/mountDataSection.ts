import { vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';

export const ADAPTERS = ['native', 'bootstrap-vue3', 'tailwind-vue3'];

/** The one thing mocked: the transport. The endpoint answers `body`; the returned spy shows whether it was asked. */
export function respond(body: unknown) {
  const fetchSpy = vi
    .fn()
    .mockResolvedValue({ ok: true, status: 200, statusText: 'OK', json: () => Promise.resolve(body) });

  vi.stubGlobal('fetch', fetchSpy);

  return fetchSpy;
}

/** A page of the given sections, rendered for a visitor, or for the editor when `editor` is set. */
export async function mountSections(
  schema: Array<{ identifier: string; data: Record<string, unknown> }>,
  { adapter = 'native', locale = 'en', editor = false } = {}
) {
  const pinia = createPinia();

  setActivePinia(pinia);

  if (editor) {
    const { usePageBuilderStore } = await import('../../../store/usePageBuilderStore');

    usePageBuilderStore().setEditorMode(true);
  }

  return mount(Render, {
    global: { plugins: [pinia], mocks: { $i18n: { locale, fallbackLocale: 'en' } } },
    props: { adapter, schema: schema.map(section => ({ ...section, items: [] })) }
  } as any);
}

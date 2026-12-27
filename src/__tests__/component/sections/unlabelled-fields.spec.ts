// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const ADAPTERS = ['native', 'bootstrap-vue3', 'tailwind-vue3'];

async function mountPage(section: Record<string, unknown>, adapter: string, selector: string): Promise<VueWrapper> {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(false);

  const page = mount(Render, {
    attachTo: document.body,
    global: { plugins: [pinia], mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } } },
    props: { adapter, schema: [section] }
  } as never);

  // The sections load their templates lazily; the default 1 s is too short when the suite runs in parallel.
  await vi.waitFor(() => expect(page.find(selector).exists()).toBe(true), { timeout: 10000 });

  return page;
}

const heroWithForm = { identifier: 'hero', data: { main: { variant: 'with-form' } } };
const heroFields = (page: VueWrapper) => page.findAll('input').map(field => field.attributes());

afterEach(() => {
  document.body.innerHTML = '';
  document.documentElement.lang = '';
});

describe('hero lead card', () => {
  it.each(ADAPTERS)('%s: every field has an accessible name', async adapter => {
    const page = await mountPage(heroWithForm, adapter, 'input');

    expect(heroFields(page).map(attrs => attrs['aria-label'])).toEqual(['Name', 'Email', 'Company']);
  });

  it.each(ADAPTERS)('%s: the field hints are in the page language, not always English', async adapter => {
    document.documentElement.lang = 'uk';
    const page = await mountPage(heroWithForm, adapter, 'input');

    expect(heroFields(page).map(attrs => attrs.placeholder)).toEqual(['Ім’я', 'Email', 'Компанія']);
  });
});

describe('newsletter', () => {
  it.each(ADAPTERS)('%s: the email field has an accessible name', async adapter => {
    const page = await mountPage({ identifier: 'newsletter', data: { main: {} } }, adapter, 'input[type="email"]');

    expect(page.find('input[type="email"]').attributes('aria-label')).toBe('Email address');
  });
});

describe('section card', () => {
  it.each(ADAPTERS)('%s: its side images are decorative for a screen reader', async adapter => {
    const section = {
      identifier: 'section-card',
      data: { main: { 'left-image': '/left.svg', 'right-image': '/right.svg' } }
    };
    const page = await mountPage(section, adapter, 'img');

    expect(page.findAll('img').map(image => image.attributes('alt'))).toEqual(['', '']);
  });
});

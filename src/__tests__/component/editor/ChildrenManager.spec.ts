// @vitest-environment jsdom
import { describe, test, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import ChildrenManager from '../../../editor/ChildrenManager.vue';

function makeRow(id: string, mainData: Record<string, unknown>) {
  return {
    getId: () => id,
    getData: (path: string) => {
      const [bucket, key] = path.split('.');

      return bucket === 'main' ? mainData[key] : undefined;
    }
  };
}

function makeElement(rows: ReturnType<typeof makeRow>[]) {
  return {
    getItems: () => ({
      list: () => rows,
      reorder: () => {}
    })
  };
}

const config = { label: 'Items', displayField: 'title', childIdentifier: 'faq-item' };

describe('ChildrenManager — resolveMultiLang empty-string fallback', () => {
  beforeEach(() => setActivePinia(createPinia()));

  test('falls through to a non-empty locale when the current locale is an empty string', () => {
    const row = makeRow('r1', { title: { en: '', uk: 'Привіт' } });
    const w = mount(ChildrenManager, {
      propsData: { element: makeElement([row]), config },
      mocks: { $i18n: { locale: 'en', fallbackLocale: 'uk' }, $t: (key: string) => key }
    });

    // Both 'en' (current locale) and the object's own 'en' slot are empty —
    // must fall through to the fallback locale 'uk', NOT render blank.
    expect(w.find('.pb-cm-name').text()).toBe('Привіт');
  });

  test('renders the value normally when the current locale slot is non-empty', () => {
    const row = makeRow('r1', { title: { en: 'Hello', uk: 'Привіт' } });
    const w = mount(ChildrenManager, {
      propsData: { element: makeElement([row]), config },
      mocks: { $i18n: { locale: 'en', fallbackLocale: 'uk' }, $t: (key: string) => key }
    });

    expect(w.find('.pb-cm-name').text()).toBe('Hello');
  });

  test('shows the empty-state label only when EVERY locale slot is genuinely empty', () => {
    const row = makeRow('r1', { title: { en: '', uk: '' } });
    const w = mount(ChildrenManager, {
      propsData: { element: makeElement([row]), config },
      mocks: { $i18n: { locale: 'en', fallbackLocale: 'uk' }, $t: (key: string) => key }
    });

    expect(w.find('.pb-cm-name').text()).toBe('page-builder.children.empty');
  });

  test('strips HTML from the resolved display value', () => {
    const row = makeRow('r1', { title: '<p>Bold <b>text</b></p>' });
    const w = mount(ChildrenManager, {
      propsData: { element: makeElement([row]), config },
      mocks: { $i18n: { locale: 'en', fallbackLocale: 'uk' }, $t: (key: string) => key }
    });

    expect(w.find('.pb-cm-name').text()).toBe('Bold text');
  });
});

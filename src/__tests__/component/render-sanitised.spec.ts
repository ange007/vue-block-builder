// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: { button: 'button', container: 'div', row: 'div', col: 'div', badge: 'span' }
};

vi.mock('../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (k: string) => (_testAdapter.components as any)[k]
}));

import FaqItem from '../../blocks/render/native/FaqItem.vue';
import TeamMember from '../../blocks/render/native/TeamMember.vue';
import Button from '../../elements/render/native/Button.vue';
import Raw from '../../elements/render/native/Raw.vue';

function makeElement(identifier: string, main: Record<string, any>) {
  const data: any = { main, additional: {} };

  return {
    _items: [] as any[],
    view: null as any,
    initForView(v: any) {
      this.view = v;

      return this;
    },
    getData(key: string, def?: any) {
      let val: any = data;

      for (const p of key.split('.')) {
        val = val?.[p];
      }

      return val ?? def;
    },
    getAllData: () => data,
    readStyles: () => ({}),
    readClasses: () => [],
    getItems() {
      return { list: () => this._items, count: () => this._items.length };
    },
    getItemsCount: () => 0,
    getId: () => `${identifier}-id`,
    getIndex: () => 1,
    getIdentifier: () => identifier,
    canBeSelected: () => true,
    getProp: () => undefined
  };
}

function render(component: any, identifier: string, main: Record<string, any>, provide: Record<string, any> = {}) {
  setActivePinia(createPinia());

  return mount(component, {
    mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } },
    provide,
    propsData: { id: `${identifier}-id`, element: makeElement(identifier, main) }
  });
}

describe('render templates never emit stored HTML or URLs as given', () => {
  test('a FAQ answer with an onerror image and a script keeps the image, loses the handler and the script', () => {
    const w = render(FaqItem, 'faq-item', {
      question: '<b>Q</b><script>alert(1)</script>',
      answer: '<p>fine <em>text</em></p><img src=x onerror=alert(1)><script>alert(2)</script>'
    });
    const html = w.html();

    expect(html).toContain('<img src="x">');
    expect(html).toContain('<em>text</em>');
    expect(html).toContain('<b>Q</b>');
    expect(html).not.toMatch(/onerror/i);
    expect(html).not.toMatch(/<script/i);
    expect(w.find('script').exists()).toBe(false);
    expect(w.find('img').attributes('onerror')).toBeUndefined();
  });

  test('a button with a javascript: url renders with no href; a normal one keeps it', () => {
    const bad = render(Button, 'button', { url: 'javascript:alert(1)', text: 'Go' });

    expect(bad.find('a').exists()).toBe(true);
    expect(bad.find('a').attributes('href')).toBeUndefined();
    expect(bad.html()).not.toMatch(/javascript:/i);

    const ok = render(Button, 'button', { url: 'https://example.com/x', text: 'Go' });

    expect(ok.find('a').attributes('href')).toBe('https://example.com/x');
  });

  test('team member: bad social links and photo are dropped, good ones kept', () => {
    const w = render(TeamMember, 'team-member', {
      name: '<img src=x onerror=alert(1)>Ann',
      photo: 'javascript:alert(1)',
      linkedin: 'javascript:alert(2)',
      github: 'https://github.com/ann'
    });
    const hrefs = Array.from((w.element as HTMLElement).querySelectorAll('a')).map(a => a.getAttribute('href'));

    expect(hrefs).toContain('https://github.com/ann');
    expect(hrefs.filter((h: any) => h && /javascript/i.test(h))).toHaveLength(0);
    expect(w.html()).not.toMatch(/onerror|javascript:/i);
  });

  test('raw element: sanitised by default', () => {
    const w = render(Raw, 'raw', {
      content: '<p style="margin:0">a</p><span onclick="alert(1)">b</span><script>alert(1)</script>'
    });

    expect(w.html()).toContain('<p style="margin:0">a</p>');
    expect(w.html()).toContain('<span>b</span>');
    expect(w.html()).not.toMatch(/onclick|<script/i);
  });

  test('raw element: full HTML only when the host passes allow-raw-html', () => {
    const w = render(
      Raw,
      'raw',
      { content: '<span data-x="1" onclick="void 0">b</span>' },
      { 'pb-allow-raw-html': true }
    );

    expect(w.html()).toContain('onclick="void 0"');
    expect(w.html()).toContain('data-x="1"');
  });
});

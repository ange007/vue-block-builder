// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { defineComponent, h } from 'vue';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createPluginRegistry } from 'vue-edit-form-inputs';

import Render from '../../../views/Render.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { SEARCH_DEBOUNCE_MS } from '../../../composables/useSearchOptions';

type Field = Record<string, unknown>;

const serviceField: Field = {
  key: 'service',
  label: 'Service',
  type: 'select',
  required: true,
  options: 'plumber|Plumber\nelectrician|Electrician'
};
const settlementField: Field = {
  key: 'settlement',
  label: 'Settlement',
  type: 'autocomplete',
  'options-url': '/api/settlements',
  'result-path': 'data',
  'value-key': 'slug',
  'label-key': 'name'
};
const templates = { 'submit-url': '/uk/{service}/{settlement}', 'submit-fallbacks': '/uk/{service}' };

const settlements = [
  { slug: 'kyiv', name: 'Kyiv' },
  { slug: 'kyivske', name: 'Kyivske' },
  { slug: 'lviv', name: 'Lviv' }
];

let navigate: ReturnType<typeof vi.fn>;
let push: ReturnType<typeof vi.fn>;

beforeEach(() => {
  navigate = vi.fn();
  push = vi.fn();
  vi.stubGlobal('location', { assign: navigate });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

async function mountSearch(
  fields: Field[],
  main: Record<string, unknown> = {},
  props: Record<string, unknown> = {},
  options: { editor?: boolean; router?: boolean; adapter?: string } = {}
): Promise<VueWrapper> {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(!!options.editor);

  const page = mount(Render, {
    attachTo: document.body,
    global: {
      plugins: [pinia],
      mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' }, ...(options.router ? { $router: { push } } : {}) }
    },
    props: {
      adapter: options.adapter ?? 'native',
      schema: [{ identifier: 'search', data: { main: { fields, ...templates, ...main } } }],
      ...props
    }
  } as any);

  await vi.waitFor(() => expect(page.find('form').exists()).toBe(true));

  return page;
}

/** One call, with this argument. */
const expectOnce = (spy: ReturnType<typeof vi.fn>, arg: unknown): void => {
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy).toHaveBeenCalledWith(arg);
};

const input = (page: VueWrapper, key: string) => page.find(`[name="${key}"]`);

describe('search section, submit', () => {
  it('goes to the main URL template when every placeholder has a value', async () => {
    const page = await mountSearch([serviceField, { ...settlementField, 'options-url': '' }]);

    await input(page, 'service').setValue('plumber');
    await input(page, 'settlement').setValue('kyiv');
    await page.find('form').trigger('submit');
    await flushPromises();

    expectOnce(navigate, '/uk/plumber/kyiv');
  });

  it('falls back to the next template when a placeholder has no value', async () => {
    const page = await mountSearch([serviceField, { ...settlementField, 'options-url': '' }]);

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    expectOnce(navigate, '/uk/plumber');
  });

  it('fills {locale} in the URL template with the page language', async () => {
    const page = await mountSearch([serviceField, { ...settlementField, 'options-url': '' }], {
      'submit-url': '/{locale}/{service}/{settlement}',
      'submit-fallbacks': '/{locale}/{service}'
    });

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    expectOnce(navigate, '/en/plumber');
  });

  it('tells the host hook the page language', async () => {
    const onSearchSubmit = vi.fn(() => false as const);
    const page = await mountSearch([serviceField], {}, { onSearchSubmit });

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    expect(onSearchSubmit).toHaveBeenCalledWith({ service: 'plumber' }, expect.objectContaining({ locale: 'en' }));
  });

  it('URL-encodes what the visitor typed', async () => {
    const page = await mountSearch([{ key: 'q', label: 'Query', type: 'text' }], { 'submit-url': '/search?q={q}' });

    await input(page, 'q').setValue('a b&c');
    await page.find('form').trigger('submit');
    await flushPromises();

    expectOnce(navigate, '/search?q=a%20b%26c');
  });

  it('a URL returned by the host hook wins over the templates', async () => {
    const onSearchSubmit = vi.fn(() => '/custom/place');
    const page = await mountSearch([serviceField], {}, { onSearchSubmit });

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    expect(onSearchSubmit).toHaveBeenCalledWith(
      { service: 'plumber' },
      expect.objectContaining({ url: '/uk/plumber' })
    );
    expectOnce(navigate, '/custom/place');
  });

  it('a hook that returns nothing leaves the navigation to the templates, and false stops it', async () => {
    const seen = vi.fn().mockReturnValueOnce(undefined).mockReturnValueOnce(false);
    const page = await mountSearch([serviceField], {}, { onSearchSubmit: seen });

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();
    expectOnce(navigate, '/uk/plumber');

    await page.find('form').trigger('submit');
    await flushPromises();
    expect(seen).toHaveBeenCalledTimes(2);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('goes through the host router when the app has one, instead of the location', async () => {
    const page = await mountSearch([serviceField], {}, {}, { router: true });

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    expectOnce(push, '/uk/plumber');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('never navigates to a javascript: address, whoever gave it', async () => {
    const page = await mountSearch([serviceField], {}, { onSearchSubmit: () => 'javascript:alert(1)' });

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    expect(navigate).not.toHaveBeenCalled();
  });

  it('in the editor, submitting goes nowhere', async () => {
    const onSearchSubmit = vi.fn();
    const page = await mountSearch([serviceField], {}, { onSearchSubmit }, { editor: true });

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    expect(navigate).not.toHaveBeenCalled();
    expect(onSearchSubmit).not.toHaveBeenCalled();
  });
});

describe('search section, required fields', () => {
  it.each([
    ['select', serviceField, 'service'],
    ['text', { key: 'q', label: 'Query', type: 'text', required: true }, 'q'],
    ['autocomplete', { ...settlementField, required: true }, 'settlement']
  ])('an empty required %s field blocks the submit and is announced on the field', async (_type, field, key) => {
    const onSearchSubmit = vi.fn();
    const page = await mountSearch([{ ...field, 'required-message': 'Fill this in' }], {}, { onSearchSubmit });

    await page.find('form').trigger('submit');
    await flushPromises();

    const control = input(page, key);
    const message = page.find(`#${control.attributes('aria-describedby')}`);

    expect(control.attributes('aria-invalid')).toBe('true');
    expect(message.text()).toBe('Fill this in');
    expect(message.attributes('role')).toBe('alert');
    expect(navigate).not.toHaveBeenCalled();
    expect(onSearchSubmit).not.toHaveBeenCalled();
  });

  it('the error goes away once the field has a value', async () => {
    const page = await mountSearch([serviceField]);

    await page.find('form').trigger('submit');
    await flushPromises();
    expect(input(page, 'service').attributes('aria-invalid')).toBe('true');

    await input(page, 'service').setValue('plumber');

    expect(input(page, 'service').attributes('aria-invalid')).toBeUndefined();
    expect(page.find('[role="alert"]').exists()).toBe(false);
  });

  it('a field of an unfilled required text input is refused with the default message', async () => {
    const page = await mountSearch([{ key: 'q', label: 'Query', type: 'text', required: true }]);

    await page.find('form').trigger('submit');
    await flushPromises();

    expect(page.find('[role="alert"]').text()).toBe('This field is required.');
  });
});

describe('search section, markup', () => {
  it('every field has a label bound to its control, inside a real form', async () => {
    const page = await mountSearch([serviceField, settlementField, { key: 'q', label: 'Query', type: 'text' }]);

    expect(page.find('form[role="search"]').exists()).toBe(true);

    for (const key of ['service', 'settlement', 'q']) {
      const control = input(page, key);
      const label = page.find(`label[for="${control.attributes('id')}"]`);

      expect(label.exists()).toBe(true);
      expect(label.text()).not.toBe('');
    }
  });

  it('the stacked variant and the card variant differ in their class', async () => {
    const stacked = await mountSearch([serviceField], { variant: 'stacked' });

    expect(stacked.find('.pb-search').classes()).toContain('pb-search--stacked');
    stacked.unmount();

    const card = await mountSearch([serviceField]);

    expect(card.find('.pb-search').classes()).toContain('pb-search--card');
  });

  it('the trust line is shown under the button when set, and absent when not', async () => {
    const withTrust = await mountSearch([serviceField], { 'trust-text': 'Free, no sign-up' });

    expect(withTrust.find('.pb-search__trust').text()).toBe('Free, no sign-up');
    withTrust.unmount();

    const without = await mountSearch([serviceField]);

    expect(without.find('.pb-search__trust').exists()).toBe(false);
  });

  it.each(['native', 'bootstrap-vue3', 'tailwind-vue3'])(
    'the %s render draws the form with its controls',
    async adapter => {
      const page = await mountSearch([serviceField, settlementField], {}, {}, { adapter });

      expect(page.find('select[name="service"]').exists()).toBe(true);
      expect(page.find('input[role="combobox"][name="settlement"]').exists()).toBe(true);
      expect(page.find('button[type="submit"]').text()).toBe('Search');
    }
  );
});

describe('search section, select options', () => {
  it('static options are listed with the placeholder first', async () => {
    const page = await mountSearch([{ ...serviceField, placeholder: 'Pick one' }]);
    const options = page.findAll('select[name="service"] option');

    expect(options.map(o => o.text())).toEqual(['Pick one', 'Plumber', 'Electrician']);
    expect(options.map(o => o.attributes('value'))).toEqual(['', 'plumber', 'electrician']);
  });

  it('options from an endpoint are asked for once on mount, through the host transport', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue({ data: [{ slug: 'a', name: 'Alpha' }] });
    const page = await mountSearch(
      [
        {
          key: 'kind',
          label: 'Kind',
          type: 'select',
          'options-url': '/api/kinds',
          'result-path': 'data',
          'value-key': 'slug',
          'label-key': 'name'
        }
      ],
      {},
      { dataSourceFetch }
    );

    await vi.waitFor(() => expect(page.findAll('select[name="kind"] option')).toHaveLength(2));

    expect(dataSourceFetch).toHaveBeenCalledOnce();
    expect((dataSourceFetch.mock.calls[0] as any[])[0].url).toBe('/api/kinds');
    expect(page.findAll('select[name="kind"] option')[1].text()).toBe('Alpha');
  });

  it('in the editor an endpoint is not asked', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue({ data: [] });

    await mountSearch(
      [{ key: 'kind', label: 'Kind', type: 'select', 'options-url': '/api/kinds' }],
      {},
      { dataSourceFetch },
      { editor: true }
    );
    await flushPromises();

    expect(dataSourceFetch).not.toHaveBeenCalled();
  });
});

describe('search section, autocomplete', () => {
  const typeInto = async (page: VueWrapper, text: string) => {
    await input(page, 'settlement').setValue(text);
  };

  async function mountAutocomplete(extra: Record<string, unknown> = {}, options = {}) {
    const dataSourceFetch = vi.fn(async (request: { url: string }) => ({
      data: settlements.filter(s =>
        s.name.toLowerCase().includes(new URL(request.url, 'http://x').searchParams.get('q') ?? '')
      )
    }));
    const page = await mountSearch([serviceField, settlementField], extra, { dataSourceFetch }, options);

    vi.useFakeTimers();

    return { page, dataSourceFetch };
  }

  it('asks for options after the visitor pauses typing, once, with the typed text', async () => {
    const { page, dataSourceFetch } = await mountAutocomplete();

    await typeInto(page, 'ky');
    await typeInto(page, 'kyi');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS - 1);
    expect(dataSourceFetch).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2);
    await flushPromises();

    expect(dataSourceFetch).toHaveBeenCalledOnce();
    expect((dataSourceFetch.mock.calls[0] as any[])[0].url).toBe('/api/settlements?q=kyi');
    expect(page.findAll('[role="option"]').map(o => o.text())).toEqual(['Kyiv', 'Kyivske']);
  });

  it('too little typed asks for nothing', async () => {
    const { page, dataSourceFetch } = await mountAutocomplete();

    await typeInto(page, 'k');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS * 2);

    expect(dataSourceFetch).not.toHaveBeenCalled();
  });

  it('arrow keys move the highlight and Enter chooses it, without submitting the form', async () => {
    const { page } = await mountAutocomplete();
    const combobox = input(page, 'settlement');

    await typeInto(page, 'kyi');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS + 1);
    await flushPromises();

    expect(combobox.attributes('aria-expanded')).toBe('true');

    await combobox.trigger('keydown', { key: 'ArrowDown' });
    await combobox.trigger('keydown', { key: 'ArrowDown' });
    const options = page.findAll('[role="option"]');

    expect(options[1].attributes('aria-selected')).toBe('true');
    expect(combobox.attributes('aria-activedescendant')).toBe(options[1].attributes('id'));

    await combobox.trigger('keydown', { key: 'Enter' });
    await flushPromises();

    expect((combobox.element as HTMLInputElement).value).toBe('Kyivske');
    expect(combobox.attributes('aria-expanded')).toBe('false');
    expect(navigate).not.toHaveBeenCalled();

    await input(page, 'service').setValue('plumber');
    await page.find('form').trigger('submit');
    await flushPromises();

    // The URL carries the chosen option's value, not the text shown.
    expectOnce(navigate, '/uk/plumber/kyivske');
  });

  it('ArrowUp wraps to the last option and Escape closes the list', async () => {
    const { page } = await mountAutocomplete();
    const combobox = input(page, 'settlement');

    await typeInto(page, 'kyi');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS + 1);
    await flushPromises();

    await combobox.trigger('keydown', { key: 'ArrowUp' });
    expect(page.findAll('[role="option"]')[1].attributes('aria-selected')).toBe('true');

    await combobox.trigger('keydown', { key: 'Escape' });
    expect(combobox.attributes('aria-expanded')).toBe('false');
  });

  it('typed text that was not chosen from the options is not a value', async () => {
    const { page } = await mountAutocomplete();

    await input(page, 'service').setValue('plumber');
    await typeInto(page, 'nowhere');
    await page.find('form').trigger('submit');
    await flushPromises();

    expectOnce(navigate, '/uk/plumber');
  });

  it('a failed request leaves the list empty and the form usable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const dataSourceFetch = vi.fn().mockRejectedValue(new Error('down'));
    const page = await mountSearch([settlementField], {}, { dataSourceFetch });

    vi.useFakeTimers();
    await typeInto(page, 'kyi');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS + 1);
    await flushPromises();

    expect(page.findAll('[role="option"]')).toHaveLength(0);
    expect(warn).toHaveBeenCalled();
  });

  it('in the editor the typed text asks for nothing', async () => {
    const { page, dataSourceFetch } = await mountAutocomplete({}, { editor: true });

    await typeInto(page, 'kyi');
    await vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS * 2);
    await flushPromises();

    expect(dataSourceFetch).not.toHaveBeenCalled();
  });
});

describe('search section, input plugins', () => {
  const picker = defineComponent({
    props: {
      modelValue: { type: [String, Number, Object, null], default: null },
      id: { type: String, default: '' },
      name: { type: String, default: '' }
    },
    emits: ['update:modelValue'],
    render() {
      return h(
        'button',
        {
          type: 'button',
          id: this.id,
          'data-picker': this.name,
          onClick: () => this.$emit('update:modelValue', { value: 'north' })
        },
        String(this.modelValue ?? 'choose')
      );
    }
  });

  it('a field whose type is a registered plugin is drawn with that plugin, and its value is submitted', async () => {
    const inputRegistry = createPluginRegistry();

    inputRegistry.register({ name: 'region-picker', type: 'region-picker', component: picker });
    const page = await mountSearch(
      [{ key: 'region', label: 'Region', type: 'region-picker' }],
      { 'submit-url': '/uk/{region}' },
      { inputRegistry }
    );
    const control = page.find('[data-picker="region"]');

    expect(control.exists()).toBe(true);
    expect(page.find(`label[for="${control.attributes('id')}"]`).text()).toBe('Region');

    await control.trigger('click');
    await page.find('form').trigger('submit');
    await flushPromises();

    expectOnce(navigate, '/uk/north');
  });

  it('a type nobody registered is a plain text box', async () => {
    const page = await mountSearch(
      [{ key: 'region', label: 'Region', type: 'region-picker' }],
      {},
      {
        inputRegistry: createPluginRegistry()
      }
    );

    expect(page.find('input[type="text"][name="region"]').exists()).toBe(true);
  });
});

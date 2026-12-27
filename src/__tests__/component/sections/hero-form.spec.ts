// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import * as bvn from 'bootstrap-vue-next';
import Render from '../../../views/Render.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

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

async function mountHero(
  props: Record<string, unknown> = {},
  options: { adapter?: string; editor?: boolean; main?: Record<string, unknown>; locale?: string } = {}
): Promise<VueWrapper> {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(!!options.editor);
  page = mount(Render, {
    attachTo: document.body,
    global: {
      plugins: [pinia],
      components: bootstrapComponents,
      mocks: { $i18n: { locale: options.locale ?? 'en', fallbackLocale: 'en' } }
    },
    props: {
      adapter: options.adapter ?? 'native',
      schema: [{ identifier: 'hero', data: { main: { variant: 'with-form', title: 'Hi', ...options.main } } }],
      ...props
    }
  } as any);
  await vi.waitFor(() => expect(page!.find('form').exists()).toBe(true));

  return page;
}

async function fill(wrapper: VueWrapper, values: Record<string, string>): Promise<void> {
  for (const [name, value] of Object.entries(values)) {
    await wrapper.find(`[name="${name}"]`).setValue(value);
  }
}

async function submit(wrapper: VueWrapper): Promise<void> {
  await wrapper.find('form').trigger('submit');
  await flushPromises();
}

const valid = { name: 'Ann', email: 'ann@example.com', company: 'Acme' };

describe('hero with form, submit through the host hook', () => {
  it.each(['native', 'bootstrap-vue3', 'tailwind-vue3'])(
    'the %s render gives the values to the host hook',
    async adapter => {
      const onFormSubmit = vi.fn().mockResolvedValue(undefined);
      const wrapper = await mountHero({ onFormSubmit }, { adapter });

      await fill(wrapper, valid);
      await submit(wrapper);

      expect(onFormSubmit).toHaveBeenCalledTimes(1);
      const payload = onFormSubmit.mock.calls[0][0];

      expect(payload.formKey).toBe('hero');
      expect(payload.values).toEqual({ Name: 'Ann', Email: 'ann@example.com', Company: 'Acme' });
      expect(payload.fields.map((f: any) => [f.name, f.value])).toEqual([
        ['name', 'Ann'],
        ['email', 'ann@example.com'],
        ['company', 'Acme']
      ]);
    }
  );

  it('does not call the hook while a required field is empty, and announces the error on the field', async () => {
    const onFormSubmit = vi.fn();
    const wrapper = await mountHero({ onFormSubmit });

    await fill(wrapper, { email: 'ann@example.com' });
    await submit(wrapper);

    expect(onFormSubmit).not.toHaveBeenCalled();
    const name = wrapper.find('[name="name"]');
    const alert = wrapper.find(`#${name.attributes('aria-describedby')}`);

    expect(name.attributes('aria-invalid')).toBe('true');
    expect(alert.attributes('role')).toBe('alert');
    expect(alert.text()).toBe('This field is required.');
    expect(wrapper.find('[name="email"]').attributes('aria-invalid')).toBeUndefined();
  });

  it('does not call the hook for an email without a domain', async () => {
    const onFormSubmit = vi.fn();
    const wrapper = await mountHero({ onFormSubmit });

    await fill(wrapper, { name: 'Ann', email: 'ann@' });
    await submit(wrapper);

    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(wrapper.find('[name="email"]').attributes('aria-invalid')).toBe('true');
  });

  it('prevents the native submit', async () => {
    const wrapper = await mountHero({ onFormSubmit: vi.fn().mockResolvedValue(undefined) });
    const event = new Event('submit', { cancelable: true, bubbles: true });

    wrapper.find('form').element.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('is busy until the hook settles: button disabled, form marked busy, a second submit ignored', async () => {
    let finish!: () => void;
    const onFormSubmit = vi.fn(() => new Promise<void>(resolve => (finish = resolve)));
    const wrapper = await mountHero({ onFormSubmit });

    await fill(wrapper, valid);
    await submit(wrapper);
    await submit(wrapper);

    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(wrapper.find('form').attributes('aria-busy')).toBe('true');
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined();

    finish();
    await flushPromises();

    expect(wrapper.find('form').attributes('aria-busy')).toBeUndefined();
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined();
  });

  it('shows the default thank-you as a status message when the hook resolves', async () => {
    const wrapper = await mountHero({ onFormSubmit: vi.fn().mockResolvedValue(undefined) });

    await fill(wrapper, valid);
    await submit(wrapper);

    const message = wrapper.find('.pb-hero-form-message');

    expect(message.text()).toBe('Thank you! We will be in touch.');
    expect(message.attributes('role')).toBe('status');
  });

  it('shows the success message the author wrote for the page language', async () => {
    const wrapper = await mountHero(
      { onFormSubmit: vi.fn().mockResolvedValue(undefined) },
      { locale: 'uk', main: { 'form-success-message': { en: 'Thanks!', uk: 'Дякуємо, чекайте дзвінка' } } }
    );

    await fill(wrapper, valid);
    await submit(wrapper);

    expect(wrapper.find('.pb-hero-form-message').text()).toBe('Дякуємо, чекайте дзвінка');
  });

  it('shows the error message as an alert when the hook rejects', async () => {
    const wrapper = await mountHero(
      { onFormSubmit: vi.fn().mockRejectedValue(new Error('HTTP 500')) },
      { main: { 'form-error-message': { en: 'Try later' } } }
    );

    await fill(wrapper, valid);
    await submit(wrapper);

    const message = wrapper.find('.pb-hero-form-message');

    expect(message.text()).toBe('Try later');
    expect(message.attributes('role')).toBe('alert');
  });

  it('treats { ok: false, message } from the hook as a failure and shows its message', async () => {
    const wrapper = await mountHero({ onFormSubmit: vi.fn().mockResolvedValue({ ok: false, message: 'Spam?' }) });

    await fill(wrapper, valid);
    await submit(wrapper);

    expect(wrapper.find('.pb-hero-form-message--error').text()).toBe('Spam?');
  });

  it('shows the hook message with { ok: true, message }', async () => {
    const wrapper = await mountHero({ onFormSubmit: vi.fn().mockResolvedValue({ ok: true, message: 'Got it, #42' }) });

    await fill(wrapper, valid);
    await submit(wrapper);

    expect(wrapper.find('.pb-hero-form-message--success').text()).toBe('Got it, #42');
  });
});

describe('hero with form, no host hook', () => {
  it('on the live site tells the visitor it could not be sent, instead of a success that did not happen', async () => {
    const wrapper = await mountHero();

    await fill(wrapper, valid);
    await submit(wrapper);

    expect(wrapper.find('.pb-hero-form-message--success').exists()).toBe(false);
    expect(wrapper.find('.pb-hero-form-message--error').text()).toBe(
      'The message could not be sent. Please try again.'
    );
  });

  it('in the editor says the form is not connected and does not crash', async () => {
    const wrapper = await mountHero({}, { editor: true });

    await fill(wrapper, valid);
    await submit(wrapper);

    expect(wrapper.find('.pb-hero-form-message--preview').text()).toContain('on-form-submit');
  });

  it('still validates required fields', async () => {
    const wrapper = await mountHero();

    await submit(wrapper);

    expect(wrapper.find('[name="name"]').attributes('aria-invalid')).toBe('true');
    expect(wrapper.find('.pb-hero-form-message').exists()).toBe(false);
  });
});

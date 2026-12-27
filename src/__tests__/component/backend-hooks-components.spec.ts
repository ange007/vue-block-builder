// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../views/Render.vue';
import { PageBuilder } from '../../index';
import BuilderImagePlugin from '../../editor-inputs/BuilderImagePlugin.vue';
import BuilderLinkPlugin from '../../editor-inputs/BuilderLinkPlugin.vue';
import { PB_RESOLVE_LINKS_KEY } from '../../composables/useIntegrations';
import { createNativeAdapter } from '../../adapters/base/native';
import { PB_ADAPTER_KEY } from '../../adapters';

/**
 * The host functions that need a mounted component: the image upload, the link picker, and the
 * form / newsletter submissions of the public renderer. Every case also checks that the network is
 * not touched when the host brings its own function.
 */
const mocks = { $t: (k: string) => k };
const native = createNativeAdapter();
const provide = { [PB_ADAPTER_KEY as any]: native };

let fetchSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchSpy = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ url: '/from-rest.png' }) });
  vi.stubGlobal('fetch', fetchSpy);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const pickFile = async (w: ReturnType<typeof mount>, file: File) => {
  const input = w.find('input[type="file"]');

  Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
  await input.trigger('change');
  await flushPromises();
};

describe('image upload as a function', () => {
  const file = new File(['png'], 'logo.png', { type: 'image/png' });

  it('upload(file, ctx) writes the returned url into the field; no REST request is made', async () => {
    const upload = vi.fn().mockResolvedValue({ url: 'https://cdn.test/logo.png', width: 10 });
    const w = mount(BuilderImagePlugin, {
      global: { mocks, provide: { ...provide, pbBuilderImageUpload: { upload } } }
    });

    // The upload button exists with a function alone: no `url` is needed.
    await pickFile(w, file);

    expect(upload).toHaveBeenCalledOnce();
    expect(upload.mock.calls[0][0]).toBe(file);
    expect(upload.mock.calls[0][1]).toMatchObject({ kind: 'image' });
    expect(upload.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['https://cdn.test/logo.png']);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('a plain string result works, urlPrefix applies, and a rejecting upload shows the failure', async () => {
    const w = mount(BuilderImagePlugin, {
      global: {
        mocks,
        provide: { ...provide, pbBuilderImageUpload: { upload: async () => 'img/a.png', urlPrefix: '/storage' } }
      }
    });

    await pickFile(w, file);
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['/storage/img/a.png']);

    const failing = mount(BuilderImagePlugin, {
      global: {
        mocks,
        provide: { ...provide, pbBuilderImageUpload: { upload: () => Promise.reject(new Error('too big')) } }
      }
    });

    await pickFile(failing, file);
    expect(failing.find('.pb-builder-image-plugin__error').text()).toContain('too big');
    expect(failing.emitted('update:modelValue')).toBeUndefined();
  });

  it('the REST config still uploads (backward compatible) and a function wins over it', async () => {
    const rest = mount(BuilderImagePlugin, {
      global: { mocks, provide: { ...provide, pbBuilderImageUpload: { url: '/api/upload', headers: { A: '1' } } } }
    });

    await pickFile(rest, file);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/upload',
      expect.objectContaining({ method: 'POST', headers: { A: '1' } })
    );
    expect(rest.emitted('update:modelValue')?.at(-1)).toEqual(['/from-rest.png']);

    fetchSpy.mockClear();
    const both = mount(BuilderImagePlugin, {
      global: {
        mocks,
        provide: { ...provide, pbBuilderImageUpload: { url: '/api/upload', upload: async () => '/mine.png' } }
      }
    });

    await pickFile(both, file);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(both.emitted('update:modelValue')?.at(-1)).toEqual(['/mine.png']);
  });

  it('no upload configured: no upload button (URL-only mode is unchanged)', () => {
    const w = mount(BuilderImagePlugin, { global: { mocks, provide } });

    expect(w.find('input[type="file"]').exists()).toBe(false);
  });
});

describe('link picker (resolveLinks)', () => {
  it('suggests links from the host function as the user types and stores the chosen url', async () => {
    vi.useFakeTimers();

    const resolveLinks = vi.fn(async (q: string) => [
      { label: `About (${q})`, url: '/about', description: 'Page' },
      { label: 'Contact', url: '/contact' }
    ]);
    const w = mount(BuilderLinkPlugin, {
      props: { modelValue: '' },
      global: { provide: { [PB_RESOLVE_LINKS_KEY]: resolveLinks } }
    });
    const input = w.find('input');

    await input.trigger('focus');
    await vi.advanceTimersByTimeAsync(10);
    expect(resolveLinks).toHaveBeenCalledWith('');

    await input.setValue('abo');
    await vi.advanceTimersByTimeAsync(300);
    expect(resolveLinks).toHaveBeenLastCalledWith('abo');
    expect(w.findAll('.pb-link-plugin__item').map(i => i.find('.pb-link-plugin__label').text())).toEqual([
      'About (abo)',
      'Contact'
    ]);

    await w.findAll('.pb-link-plugin__item')[0].trigger('mousedown');
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['/about']);
    expect(w.find('.pb-link-plugin__list').exists()).toBe(false);
  });

  it('without a host function it is a plain text box that still stores what is typed', async () => {
    const w = mount(BuilderLinkPlugin, { props: { modelValue: '' } });

    await w.find('input').setValue('https://example.com');
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['https://example.com']);
    expect(w.find('.pb-link-plugin__list').exists()).toBe(false);
  });

  it('a failing resolver shows no suggestions and does not break typing', async () => {
    vi.useFakeTimers();

    const w = mount(BuilderLinkPlugin, {
      props: { modelValue: '' },
      global: { provide: { [PB_RESOLVE_LINKS_KEY]: () => Promise.reject(new Error('down')) } }
    });

    await w.find('input').trigger('focus');
    await vi.advanceTimersByTimeAsync(10);
    expect(w.find('.pb-link-plugin__list').exists()).toBe(false);
  });
});

describe('form and newsletter submissions of the public renderer (onFormSubmit)', () => {
  const formPage = [
    {
      identifier: 'form',
      data: {
        main: {
          'action-type': 'webhook',
          'action-url': '/hook',
          'success-message': 'Sent!',
          fields: [
            { type: 'text', label: 'Name', required: true },
            { type: 'email', label: 'Email' }
          ]
        }
      }
    }
  ];

  const mountRenderer = async (schema: unknown[], props: Record<string, unknown> = {}) => {
    setActivePinia(createPinia());

    const w = mount(Render as any, { props: { schema, ...props }, global: { plugins: [createPinia()], mocks } });

    await vi.waitFor(() => expect(w.find('form').exists()).toBe(true), { timeout: 5000 });

    return w;
  };

  it('the form goes to the host function: payload with values, no POST to the webhook, success shown', async () => {
    const onFormSubmit = vi.fn().mockResolvedValue(undefined);
    const w = await mountRenderer(formPage, { onFormSubmit });
    const inputs = w.findAll('input');

    await inputs[0].setValue('Ann');
    await inputs[1].setValue('ann@x.test');
    await w.find('form').trigger('submit');
    await flushPromises();

    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(onFormSubmit.mock.calls[0][0]).toMatchObject({
      formKey: 'form',
      actionType: 'webhook',
      actionUrl: '/hook',
      values: { Name: 'Ann', Email: 'ann@x.test' }
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(w.text()).toContain('Sent!');
  });

  it('<PageBuilder mode="render"> forwards the host function to its renderer', async () => {
    setActivePinia(createPinia());

    const onFormSubmit = vi.fn().mockResolvedValue(undefined);
    const w = mount(PageBuilder as any, {
      props: { mode: 'render', schema: formPage, adapter: native, onFormSubmit },
      global: { plugins: [createPinia()], mocks }
    });

    await vi.waitFor(() => expect(w.find('form').exists()).toBe(true), { timeout: 5000 });
    await w.find('form').trigger('submit');
    await flushPromises();

    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('a rejecting host function keeps the form and shows its message', async () => {
    const w = await mountRenderer(formPage, { onFormSubmit: () => Promise.reject(new Error('Captcha failed')) });

    await w.find('form').trigger('submit');
    await flushPromises();

    expect(w.find('form').exists()).toBe(true);
    expect(w.text()).toContain('Captcha failed');
  });

  it('without onFormSubmit the webhook stays the default implementation', async () => {
    const w = await mountRenderer(formPage);

    await w.findAll('input')[0].setValue('Bob');
    await w.find('form').trigger('submit');
    await flushPromises();

    expect(fetchSpy).toHaveBeenCalledWith('/hook', expect.objectContaining({ method: 'POST' }));
    expect(w.text()).toContain('Sent!');
  });
});

describe('newsletter submission of the public renderer (onFormSubmit)', () => {
  const mountRenderer = async (schema: unknown[], props: Record<string, unknown> = {}) => {
    const w = mount(Render as any, { props: { schema, ...props }, global: { plugins: [createPinia()], mocks } });

    await vi.waitFor(() => expect(w.find('form').exists()).toBe(true), { timeout: 5000 });

    return w;
  };

  it('the newsletter section hands the email to the host function and shows its success text', async () => {
    const onFormSubmit = vi.fn().mockResolvedValue(undefined);
    const w = await mountRenderer(
      [{ identifier: 'newsletter', data: { main: { action: '/subscribe', 'success-text': { en: 'Subscribed!' } } } }],
      { onFormSubmit }
    );

    await w.find('input[type="email"]').setValue('me@x.test');
    await w.find('form').trigger('submit');
    await flushPromises();

    expect(onFormSubmit.mock.calls[0][0]).toMatchObject({
      formKey: 'newsletter',
      actionUrl: '/subscribe',
      values: { email: 'me@x.test' }
    });
    expect(w.find('form').exists()).toBe(false);
    expect(w.text()).toContain('Subscribed!');
  });
});

describe('image upload reports the size', () => {
  it('a width and height in the upload result are kept for the editor, which then needs no download', async () => {
    const { measureImage } = await import('../../utils/imageDimensions');
    const upload = vi.fn().mockResolvedValue({ url: 'https://cdn.test/sized.png', width: 800, height: 600 });
    const w = mount(BuilderImagePlugin, {
      global: { mocks, provide: { ...provide, pbBuilderImageUpload: { upload } } }
    });

    await pickFile(w, new File(['png'], 'sized.png', { type: 'image/png' }));

    expect(await measureImage('https://cdn.test/sized.png')).toEqual({ width: 800, height: 600 });
  });
});

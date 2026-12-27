// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';
import { renderPage } from '../ssrRenderPage';

let push: ReturnType<typeof vi.fn>;

beforeEach(() => {
  push = vi.fn();
});

afterEach(() => {
  document.body.innerHTML = '';
});

const button = (url: string, extra: Record<string, unknown> = {}) => ({
  identifier: 'button',
  data: { main: { text: 'Go', url, ...extra } }
});

interface IMountOptions {
  props?: Record<string, unknown>;
  router?: boolean;
  locale?: string;
  adapter?: string;
}

async function mountPage(schema: unknown[], options: IMountOptions = {}): Promise<VueWrapper> {
  const pinia = createPinia();

  setActivePinia(pinia);

  const page = mount(Render, {
    attachTo: document.body,
    global: {
      plugins: [pinia],
      mocks: {
        $i18n: { locale: options.locale ?? 'uk', fallbackLocale: 'en' },
        ...(options.router ? { $router: { push } } : {})
      }
    },
    props: { adapter: options.adapter ?? 'native', schema, ...options.props }
  } as any);

  await vi.waitFor(() => expect(page.find('a, button').exists()).toBe(true));

  return page;
}

const click = (anchor: { element: Element }, init: MouseEventInit = {}): MouseEvent => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });

  anchor.element.dispatchEvent(event);

  return event;
};

describe.each(['native', 'bootstrap-vue3', 'tailwind-vue3'])('links in the %s templates', adapter => {
  it('a button fills {locale} with the page language', async () => {
    const page = await mountPage([button('/{locale}/pricing')], { adapter });

    expect(page.find('a').attributes('href')).toBe('/uk/pricing');
  });

  it('a javascript: address is never drawn as an href', async () => {
    const page = await mountPage([button('javascript:alert(1)')], { adapter });

    expect(page.html()).not.toContain('javascript:');
    expect(page.find('a').attributes('href')).toBeUndefined();
  });
});

describe('links, {locale} in every link field', () => {
  const schemas: [string, unknown[]][] = [
    [
      'footer social link',
      [{ identifier: 'footer', data: { main: { social: [{ platform: 'blog', url: '/{locale}/blog' }] } } }]
    ],
    [
      'logo-cloud logo',
      [{ identifier: 'logo-cloud', data: { main: { logos: [{ image: '/a.png', link: '/{locale}/blog' }] } } }]
    ],
    [
      'contacts social link',
      [{ identifier: 'contacts', data: { main: { social: [{ platform: 'blog', url: '/{locale}/blog' }] } } }]
    ]
  ];

  it.each(schemas)('%s', async (_name, schema) => {
    const page = await mountPage(schema);

    expect(page.find('a[href="/uk/blog"]').exists()).toBe(true);
  });

  it('a link on a page without a language drops the {locale} segment', async () => {
    const page = await mountPage([button('/{locale}/pricing')], { locale: '' });

    expect(page.find('a').attributes('href')).toBe('/pricing');
  });

  it('the server draws the filled address as a real href', async () => {
    const html = await renderPage([button('/{locale}/pricing')]);

    expect(html).toContain('href="/en/pricing"');
  });
});

describe('links, the resolve-url hook', () => {
  it('maps a CMS reference and gets the filled address, the language and the element', async () => {
    const resolveUrl = vi.fn((url: string) => (url.startsWith('page:') ? `/uk/${url.slice(5)}` : url));
    const page = await mountPage([button('page:pricing')], { props: { resolveUrl } });

    expect(page.find('a').attributes('href')).toBe('/uk/pricing');
    expect(resolveUrl).toHaveBeenCalledWith(
      'page:pricing',
      expect.objectContaining({ locale: 'uk', element: expect.anything() })
    );
  });

  it('runs after {locale} is filled', async () => {
    const resolveUrl = vi.fn((url: string) => url);

    await mountPage([button('/{locale}/pricing')], { props: { resolveUrl } });

    expect(resolveUrl.mock.calls[0][0]).toBe('/uk/pricing');
  });

  it('cannot bring an unsafe scheme in', async () => {
    const page = await mountPage([button('page:evil')], { props: { resolveUrl: () => 'javascript:alert(1)' } });

    expect(page.html()).not.toContain('javascript:');
  });

  it('is called by the server render too', async () => {
    const html = await renderPage([button('page:pricing')], { resolveUrl: () => '/en/pricing' });

    expect(html).toContain('href="/en/pricing"');
  });
});

describe('links, client-side navigation', () => {
  it('a plain click on an internal link goes through the injected $router and is not followed', async () => {
    const page = await mountPage([button('/uk/pricing')], { router: true });
    const event = click(page.find('a'));

    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/uk/pricing');
    expect(event.defaultPrevented).toBe(true);
  });

  it('the router prop wins over $router', async () => {
    const own = vi.fn();

    await mountPage([button('/uk/pricing')], { router: true, props: { router: { push: own } } }).then(page =>
      click(page.find('a'))
    );

    expect(own).toHaveBeenCalledWith('/uk/pricing');
    expect(push).not.toHaveBeenCalled();
  });

  it('the real href stays on the link', async () => {
    const page = await mountPage([button('/uk/pricing')], { router: true });

    expect(page.find('a').attributes('href')).toBe('/uk/pricing');
  });

  it.each([
    ['ctrl', { ctrlKey: true }],
    ['meta', { metaKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
    ['middle button', { button: 1 }]
  ])('a %s click is left to the browser', async (_name, init) => {
    const page = await mountPage([button('/uk/pricing')], { router: true });
    const event = click(page.find('a'), init);

    expect(push).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('a link that opens a new tab is left to the browser', async () => {
    const page = await mountPage([button('/uk/pricing', { target: '_blank' })], { router: true });
    const event = click(page.find('a'));

    expect(push).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('a download link is left to the browser', async () => {
    const page = await mountPage([button('/files/a.pdf')], { router: true });

    page.find('a').element.setAttribute('download', '');
    const event = click(page.find('a'));

    expect(push).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it.each(['https://example.com/x', '//example.com/x', 'mailto:a@b.co', '#top'])(
    'a click on %s is left to the browser',
    async url => {
      const page = await mountPage([button(url)], { router: true });
      const event = click(page.find('a'));

      expect(push).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    }
  );

  it('without a router the click is not touched', async () => {
    const page = await mountPage([button('/uk/pricing')]);
    const event = click(page.find('a'));

    expect(event.defaultPrevented).toBe(false);
  });
});

describe('links, rel of a new tab', () => {
  it('an external address that opens a new tab gets noopener noreferrer', async () => {
    const page = await mountPage([button('https://example.com', { target: '_blank' })]);

    expect(page.find('a').attributes('rel')).toBe('noopener noreferrer');
  });

  it('an address that stays in the tab gets no rel', async () => {
    const page = await mountPage([button('https://example.com', { target: '_self' })]);

    expect(page.find('a').attributes('rel')).toBeUndefined();
  });
});

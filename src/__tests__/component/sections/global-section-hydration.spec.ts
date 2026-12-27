// @vitest-environment jsdom
// The server half runs with `window` hidden, so the modules take their server branches; the browser half
// imports them again with the window back (the same two halves as faq-json-ld.hydration.spec.ts).
import { describe, it, expect, vi, afterEach } from 'vitest';

const reference = (ref: string) => ({ identifier: 'global-section', data: { main: { ref } } });
const text = (value: string) => ({ identifier: 'text', data: { main: { text: value } } });
const footer = {
  identifier: 'footer',
  data: { main: { brand: { en: 'Acme Inc' }, copyright: { en: '© Acme' } } }
};
const faqGlobal = {
  identifier: 'faq',
  data: { main: { 'json-ld': true } },
  items: [{ identifier: 'faq-item', data: { main: { question: 'Why?', answer: '<p>Because.</p>' } } }]
};
const globals = { footer: [footer], nested: [reference('footer'), footer], faq: [faqGlobal] };

const load = (name: string): Promise<any> => import(/* @vite-ignore */ name);

const plugins = (pinia: any, i18n: any) => [
  pinia.createPinia(),
  i18n.createI18n({ legacy: true, locale: 'en', fallbackLocale: 'en', messages: { en: {} } })
];

async function serverHtml(schema: unknown[], props: Record<string, unknown>): Promise<string> {
  vi.resetModules();
  vi.stubGlobal('window', undefined);
  try {
    const Vue = await import('vue');
    const { default: Render } = await import('../../../views/Render.vue');

    await import('../../../elements');
    await import('../../../sections');
    await import('../../../blocks');

    const { renderToString } = await load('@vue/server-renderer');
    const app = Vue.createSSRApp(Render as any, { schema, ...props });

    plugins(await import('pinia'), await import('vue-i18n')).forEach(p => app.use(p));

    return await renderToString(app);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('global section, hydration', () => {
  vi.setConfig({ testTimeout: 30000 });

  it('the browser adopts the server markup of a reference: the same text, no hydration warning', async () => {
    const schema = [text('Intro'), reference('footer')];
    const props = { globalSections: globals };
    const html = await serverHtml(schema, props);

    expect(html).toContain('Acme Inc');

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { default: Render } = await import('../../../views/Render.vue');

    await import('../../../elements');
    await import('../../../sections');
    await import('../../../blocks');

    const container = document.createElement('div');

    container.innerHTML = html;
    document.body.appendChild(container);

    const Vue = await import('vue');
    const app = Vue.createSSRApp(Render as any, { schema, ...props });

    plugins(await import('pinia'), await import('vue-i18n')).forEach(p => app.use(p));
    app.mount(container);

    // The sections are async components, hydrated after their import settles; Vue tags an element it has adopted.
    await vi.waitFor(() => expect((container.querySelector('footer') as any)?.__vueParentComponent).toBeTruthy());

    const mismatches = warn.mock.calls.filter(call => /hydration/i.test(String(call[0])));

    expect(mismatches).toEqual([]);
    expect(container.textContent).toContain('Intro');
    expect(container.textContent).toContain('Acme Inc');
  });
});

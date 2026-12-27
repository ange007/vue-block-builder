// @vitest-environment jsdom
// The server half runs with `window` hidden, so the modules take their server branches; the browser half
// imports them again with the window back.
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';

const faqSchema = [
  {
    identifier: 'faq',
    data: { main: { 'json-ld': true } },
    items: [{ identifier: 'faq-item', data: { main: { question: 'Why?', answer: '<p>Because.</p>' } } }]
  }
];
const contactsSchema = [
  {
    identifier: 'contacts',
    data: {
      main: { 'json-ld': true, 'json-ld-name': 'Acme Ltd', 'json-ld-type': 'localbusiness', phone: '+1 555 0100' }
    }
  }
];

const load = (name: string): Promise<any> => import(/* @vite-ignore */ name);

const plugins = (pinia: any, i18n: any) => [
  pinia.createPinia(),
  i18n.createI18n({ legacy: true, locale: 'en', fallbackLocale: 'en', messages: { en: {} } })
];

async function serverHtml(schema: unknown[]): Promise<string> {
  vi.resetModules();
  vi.stubGlobal('window', undefined);
  try {
    const Vue = await import('vue');
    const { default: Render } = await import('../../../views/Render.vue');

    await import('../../../elements');
    await import('../../../sections');
    await import('../../../blocks');

    const { renderToString } = await load('@vue/server-renderer');
    const app = Vue.createSSRApp(Render as any, { schema });

    plugins(await import('pinia'), await import('vue-i18n')).forEach(p => app.use(p));

    return await renderToString(app);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
}

// The first load of the builder's graph transforms every module: about 1.2 s of a test's 1.5 s alone, and past the
// 5 s default on a loaded runner, where the timed-out test also went on running into the next one. Done once here,
// each test then only evaluates the cached modules.
beforeAll(async () => {
  await import('vue');
  await import('../../../views/Render.vue');
  await import('../../../elements');
  await import('../../../sections');
  await import('../../../blocks');
  await load('@vue/server-renderer');
  await import('pinia');
  await import('vue-i18n');
}, 60_000);

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe.each([
  ['FAQ', faqSchema, '.pb-faq-item', (data: any) => data.mainEntity[0].name, 'Why?'],
  ['contacts organisation', contactsSchema, '.pb-contacts-section', (data: any) => data.name, 'Acme Ltd']
])('%s JSON-LD, hydration', (_label, schema, drawn, read, expected) => {
  it('the browser adopts the script the server drew: one script, no hydration warning', async () => {
    const html = await serverHtml(schema);

    expect(html.match(/application\/ld\+json/g)).toHaveLength(1);

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { default: Render } = await import('../../../views/Render.vue');

    await import('../../../elements');
    await import('../../../sections');
    await import('../../../blocks');

    const container = document.createElement('div');

    container.innerHTML = html;
    document.body.appendChild(container);

    const Vue = await import('vue');
    const app = Vue.createSSRApp(Render as any, { schema });

    plugins(await import('pinia'), await import('vue-i18n')).forEach(p => app.use(p));
    app.config.globalProperties.$pinia = plugins(await import('pinia'), await import('vue-i18n'))[0];
    app.mount(container);
    await vi.waitFor(() => expect(container.querySelector(drawn as string)).not.toBeNull());
    await Vue.nextTick();

    expect(container.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(
      (read as (data: any) => string)(
        JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!)
      )
    ).toBe(expected);
    expect(warn.mock.calls.filter(call => String(call[0]).includes('Hydration'))).toEqual([]);
  });
});

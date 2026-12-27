// @vitest-environment jsdom
import { test, expect, afterEach } from 'vitest';
import * as Vue from 'vue';
import { flushPromises } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import '../../elements';
import '../../sections';
import '../../blocks';

const load = (name: string): Promise<any> => import(/* @vite-ignore */ name);

const plugins = () => [
  createPinia(),
  createI18n({ legacy: true, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })
];

import Render from '../../views/Render.vue';

const brand = {
  profiles: [
    { id: 'default', name: 'Default', trigger: null },
    { id: 'dark', name: 'Dark', trigger: { type: 'class', target: 'body', value: 'dark-layout' } }
  ]
};
const schema = [
  {
    identifier: 'cta',
    data: {
      main: {},
      additional: {
        divider: { 'top-shape': 'tilt', 'top-color': '#ffffff', 'top-height': 80 },
        profiles: { dark: { divider: { 'top-color': '#0f172a' } } }
      }
    }
  }
];

afterEach(() => {
  document.body.className = '';
  document.body.innerHTML = '';
});

// Vue does not repair an attribute that differs between the server markup and the first client render, so a
// profile resolved while the renderer is being set up leaves the server (default) value on the page for good.
test('a dark page keeps the dark profile on a section after hydrating server markup rendered in the default profile', async () => {
  const { renderToString } = await load('@vue/server-renderer');
  const server = (Vue as any).createSSRApp(Render as any, { schema, brand });

  plugins().forEach(p => server.use(p));
  const html: string = await renderToString(server);

  expect(html).toContain('--pb-divider-top-color:#ffffff');

  const host = document.createElement('div');

  host.innerHTML = html;
  document.body.appendChild(host);
  document.body.classList.add('dark-layout');

  const app = (Vue as any).createSSRApp(Render as any, { schema, brand });

  plugins().forEach(p => app.use(p));
  app.mount(host);
  await flushPromises();

  const section = host.querySelector('.pb-cta-section') as HTMLElement;

  expect(section.style.getPropertyValue('--pb-divider-top-color')).toBe('#0f172a');
  app.unmount();
});

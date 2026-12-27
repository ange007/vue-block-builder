import * as Vue from 'vue';

import Render from '../../views/Render.vue';
import { listByCategory } from '../../core/PluginRegistry';
import '../../elements';
import '../../sections';
import '../../blocks';

// Loaded by a computed specifier.
export const load = (name: string): Promise<any> => import(/* @vite-ignore */ name);

/** The server markup as Vue wrote it, hydration anchors included. */
export async function renderPageRaw(
  schema: unknown[],
  props: Record<string, unknown> = {},
  components: Record<string, unknown> = {},
  locale = 'en'
) {
  const { createSSRApp } = Vue as any;
  const { renderToString } = await load('vue/server-renderer');
  const { createPinia } = await load('pinia');
  const { createI18n } = await load('vue-i18n');

  const app = createSSRApp(Render as any, { schema, ...props });

  app.use(createPinia());
  app.use(
    createI18n({
      legacy: true,
      locale,
      fallbackLocale: 'en',
      messages: { en: {} },
      missingWarn: false,
      fallbackWarn: false
    })
  );

  for (const [name, component] of Object.entries(components)) {
    app.component(name, component as any);
  }

  return renderToString(app) as Promise<string>;
}

export async function renderPage(
  schema: unknown[],
  props: Record<string, unknown> = {},
  components: Record<string, unknown> = {},
  locale = 'en'
) {
  const html = await renderPageRaw(schema, props, components, locale);

  // The templates carry developer comments, which a development build keeps in the output. Only the
  // empty comment (what Vue draws for a component that is not there) means anything here.
  return html.replace(/<!--(?!-->)[\s\S]*?-->/g, '');
}

/** Every built-in section a page can draw on its own: a global section reference draws what the host supplies, so it is not one. */
export const sectionIds = (): string[] =>
  listByCategory('section')
    .map((Cls: any) => Cls._identifier as string)
    .filter(id => id !== 'global-section')
    .sort();

/** The renderer's own root, with nothing inside it: the page is blank. */
export const BLANK_PAGE = /<div class="pb-render[^"]*"[^>]*><!---->/;

/**
 * A page of ONE section: the section drew an element. (An empty comment right under the root is what
 * Vue draws for a template that does not exist; an empty comment deeper down is just a `v-if` that is
 * false, which every template has.)
 */
export const isDrawn = (html: string): boolean => /<div class="pb-render[^>]*><[a-z]/.test(html);

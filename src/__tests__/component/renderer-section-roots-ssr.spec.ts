import { describe, it, expect, beforeAll } from 'vitest';

import { load, renderPage, sectionIds, isDrawn } from './ssrRenderPage';

/**
 * Every built-in section, drawn by the public renderer with each CSS-framework adapter. The adapters share
 * one contract for a section root: the author's preset, the hide-on toggles, the custom class and the
 * `pb-section` rhythm all reach the markup, whichever framework draws it.
 */
const ADAPTERS = ['bootstrap-vue3', 'tailwind-vue3'] as const;

/** Containers with no section chrome of their own (the bootstrap templates skip `readClasses()` too). */
const NO_SECTION_ROOT = new Set(['section', 'section-card']);

/** Sections that draw nothing without content of their own. */
const CONTENT: Record<string, Record<string, unknown>> = {
  'link-list': { items: [{ label: 'Docs', url: '/docs' }] },
  comparison: { columns: [{ title: 'Basic' }], rows: [{ criterion: 'Support', values: ['yes'] }] },
  table: { columns: [{ key: 'name', header: 'Name' }], rows: [{ name: 'Alpha' }] }
};

/** The announcement bar is a strip, not a padded section: it has its own class instead of pb-section. */
const ROOT_BASE = (id: string) => (id === 'announcement-bar' ? 'pb-announcement-bar' : 'pb-section');

let components: Record<string, unknown> = {};

beforeAll(async () => {
  const bvn = await load('bootstrap-vue-next');

  components = Object.fromEntries(
    Object.entries(bvn).filter(([name, value]) => /^B[A-Z]/.test(name) && value && typeof value === 'object')
  );
}, 60000);

const draw = (adapter: string, id: string, data: Record<string, any> = {}) =>
  renderPage([{ identifier: id, data: { ...data, main: { ...CONTENT[id], ...data.main } } }], { adapter }, components);

describe.each(ADAPTERS)('section markup, SSR, adapter="%s"', adapter => {
  it('draws every built-in section, none blank, and no literal <B...> tag', async () => {
    const failures: string[] = [];

    for (const id of sectionIds()) {
      const html = await draw(adapter, id);

      if (!isDrawn(html)) {
        failures.push(`${id}: drew nothing`);
      }

      if (/<B[A-Z]/.test(html)) {
        failures.push(`${id}: literal component tag ${html.match(/<B[A-Z]\w*/)![0]}`);
      }
    }

    expect(failures).toEqual([]);
  }, 60000);

  it('puts the preset, the hide-on toggles, the custom class and pb-section on the root of every section', async () => {
    const failures: string[] = [];

    for (const id of sectionIds().filter(s => !NO_SECTION_ROOT.has(s))) {
      const html = await draw(adapter, id, {
        main: { preset: 'dark', 'hide-on': ['mobile', 'desktop'] },
        custom: { class: 'my-band' }
      });
      const root = [...html.matchAll(/<[a-z]+ [^>]*class="([^"]*)"/g)]
        .map(m => m[1].split(/\s+/))
        .find(classes => classes.includes('pb-preset-dark'));

      if (!root) {
        failures.push(`${id}: no element carries the preset class`);
        continue;
      }

      for (const expected of [ROOT_BASE(id), 'pb-section-hide--mobile', 'pb-section-hide--desktop', 'my-band']) {
        if (!root.includes(expected)) {
          failures.push(`${id}: root lacks ${expected} (${root.join(' ')})`);
        }
      }
    }

    expect(failures).toEqual([]);
  }, 60000);

  it('draws the anchor of a section as the id of its root', async () => {
    const failures: string[] = [];

    for (const id of sectionIds().filter(s => !NO_SECTION_ROOT.has(s))) {
      const html = await draw(adapter, id, { main: { anchor: 'jump-here', preset: 'dark' } });

      if (
        !/<[a-z]+ [^>]*\bid="jump-here"[^>]*class="[^"]*pb-preset-dark|<[a-z]+ [^>]*class="[^"]*pb-preset-dark[^>]*\bid="jump-here"/.test(
          html
        )
      ) {
        failures.push(id);
      }
    }

    expect(failures).toEqual([]);
  }, 60000);
});

describe('section headings, SSR', () => {
  const headingTexts = (html: string): string[] =>
    [...html.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/g)]
      .map(m => m[2].replace(/<[^>]+>/g, '').trim())
      .filter(Boolean);

  it('the tailwind adapter draws every heading the bootstrap adapter draws, in every section', async () => {
    const failures: string[] = [];

    for (const id of sectionIds()) {
      const wanted = headingTexts(await draw('bootstrap-vue3', id));
      const drawn = await draw('tailwind-vue3', id);

      for (const text of wanted.filter(t => !drawn.includes(t))) {
        failures.push(`${id}: missing heading "${text}"`);
      }
    }

    expect(failures).toEqual([]);
  }, 60000);
});

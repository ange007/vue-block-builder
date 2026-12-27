import { describe, it, expect } from 'vitest';

import { load, renderPage, sectionIds, isDrawn } from './ssrRenderPage';

/**
 * The opt-in for a host whose pages are styled by Bootstrap (host apps): the same page with
 * `adapter="bootstrap-vue3"`, bootstrap-vue-next registered by the host as it is in their apps.
 */
const bootstrapComponents = async () => {
  const bvn = await load('bootstrap-vue-next');

  return Object.fromEntries(
    Object.entries(bvn).filter(([name, value]) => /^B[A-Z]/.test(name) && value && typeof value === 'object')
  );
};

describe('public renderer, SSR, adapter="bootstrap-vue3"', () => {
  it('draws every built-in section, none blank, and no literal <B...> tag', async () => {
    const components = await bootstrapComponents();
    const failures: string[] = [];

    for (const id of sectionIds()) {
      const html: string = await renderPage([{ identifier: id }], { adapter: 'bootstrap-vue3' }, components);

      if (!isDrawn(html)) {
        failures.push(`${id}: drew nothing`);
      }

      if (/<B[A-Z]/.test(html)) {
        failures.push(`${id}: literal component tag ${html.match(/<B[A-Z]\w*/)![0]}`);
      }
    }

    expect(failures).toEqual([]);
  }, 60000);
});

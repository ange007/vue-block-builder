import { describe, it, expect } from 'vitest';

import { renderPage } from './ssrRenderPage';

const schema = [{ identifier: 'cta' }];

const brand = {
  profiles: [
    {
      id: 'default',
      name: 'Default',
      trigger: null,
      palette: { colors: ['#7c3917', '#5b8a72'], fonts: { heading: 'Literata', body: 'Source Sans 3' }, radius: 'lg' }
    }
  ]
};

describe('public renderer, SSR, brand kit', () => {
  it("the server markup carries the page brand's fonts, colours and radius on the renderer root", async () => {
    const html: string = await renderPage(schema, { brand });
    const root = html.match(/<div class="pb-render[^>]*>/)![0];

    expect(root).toContain('--pb-brand-font-body:Source Sans 3');
    expect(root).toContain('--pb-brand-font-heading:Literata');
    expect(root).toContain('--pb-brand-color-1:#7c3917');
    expect(root).toContain('--pb-brand-radius:1rem');
  });

  it('a page without brand profiles draws no brand variables', async () => {
    const html: string = await renderPage(schema);

    expect(html.match(/<div class="pb-render[^>]*>/)![0]).not.toContain('--pb-brand');
  });
});

describe('public renderer, SSR, colour roles', () => {
  const withRoles = {
    profiles: [{ ...brand.profiles[0], palette: { ...brand.profiles[0].palette, roles: { surface: '#fffaf0' } } }]
  };
  const root = (html: string) => html.match(/<div class="pb-render[^>]*>/)![0];

  it('writes the public token of an explicit role and resolves every role for a colour field', async () => {
    const html = root(await renderPage(schema, { brand: withRoles }));

    expect(html).toContain('--pb-color-surface:#fffaf0');
    expect(html).toContain('--pb-role-surface:#fffaf0');
    expect(html).toContain('--pb-role-primary:#7c3917');
  });

  it('a palette without roles leaves --pb-color-* to the host CSS', async () => {
    const html = root(await renderPage(schema, { brand }));

    expect(html).not.toContain('--pb-color-');
    expect(html).toContain('--pb-role-surface:#ffffff');
  });

  it('a page without profiles still resolves the roles a colour field may point at', async () => {
    const html = root(await renderPage(schema));

    expect(html).toContain('--pb-role-surface:#ffffff');
    expect(html).not.toContain('--pb-color-');
  });
});

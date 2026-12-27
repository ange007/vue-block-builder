import { describe, it, expect } from 'vitest';

import { renderPage } from '../ssrRenderPage';

const page = (customClass: string) => [
  { identifier: 'hero', data: { main: { title: 'Hello' }, custom: { class: customClass } } }
];

describe('a section custom class, server render', () => {
  it('is in the class attribute of the section element', async () => {
    const html = await renderPage(page('my-band promo'));
    const classes = html.match(/<section[^>]*class="([^"]*)"/)![1].split(/\s+/);

    expect(classes).toEqual(expect.arrayContaining(['my-band', 'promo']));
  });

  it('keeps only safe tokens in the markup', async () => {
    const html = await renderPage(page('ok " onclick="boom()" good'));
    const tag = html.match(/<section[^>]*>/)![0];

    expect(tag).not.toContain('onclick');
    expect(tag).toMatch(/class="[^"]*\bok\b[^"]*\bgood\b/);
  });
});

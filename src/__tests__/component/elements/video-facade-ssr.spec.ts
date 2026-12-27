import { describe, it, expect } from 'vitest';

import { renderPage } from '../ssrRenderPage';

const video = (main: Record<string, unknown>) => ({ identifier: 'video', data: { main } });

describe.each(['native', 'bootstrap-vue3'])('video facade on the server (%s)', adapter => {
  it.each([
    ['YouTube', 'https://youtu.be/dQw4w9WgXcQ'],
    ['Vimeo', 'https://vimeo.com/76979871']
  ])('a %s video is server-rendered as a button without an iframe or a player host', async (_name, url) => {
    const html: string = await renderPage([video({ url, poster: '/media/cover.jpg' })], { adapter });

    expect(html).toContain('class="pb-video__play"');
    expect(html).toContain('aria-label="Play video: Video"');
    expect(html).not.toContain('<iframe');
    expect(html).not.toMatch(/youtube|vimeo|ytimg/);
  });

  it('with consent refused the server markup has no third-party address even without a poster', async () => {
    const html: string = await renderPage([video({ url: 'https://youtu.be/dQw4w9WgXcQ' })], {
      adapter,
      consent: () => false
    });

    expect(html).not.toContain('<iframe');
    expect(html).not.toMatch(/youtube|ytimg/);
  });
});

describe.each(['native', 'bootstrap-vue3', 'tailwind-vue3'])('map and embedded form on the server (%s)', adapter => {
  it('a contacts map is a notice in the server markup while maps are refused', async () => {
    const html: string = await renderPage(
      [{ identifier: 'contacts', data: { main: { 'map-url': 'https://www.google.com/maps/embed?pb=abc' } } }],
      { adapter, consent: (category: string) => category !== 'maps' }
    );

    expect(html).toContain('pb-embed-notice');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('google.com');
  });

  it('a contacts map is a lazy iframe when no consent function is given', async () => {
    const html: string = await renderPage(
      [{ identifier: 'contacts', data: { main: { 'map-url': 'https://www.google.com/maps/embed?pb=abc' } } }],
      { adapter }
    );

    expect(html).toContain('<iframe');
    expect(html).toContain('loading="lazy"');
    expect(html).not.toContain('pb-embed-notice');
  });
});

describe.each(['native', 'bootstrap-vue3'])('embedded form field on the server (%s)', adapter => {
  const form = {
    identifier: 'form',
    data: { main: { fields: [{ type: 'iframe', src: 'https://forms.example.com/f/1' }] } }
  };

  it('an iframe field is a notice while embeds are refused', async () => {
    const html: string = await renderPage([form], { adapter, consent: (category: string) => category !== 'embeds' });

    expect(html).toContain('pb-embed-notice');
    expect(html).not.toContain('forms.example.com');
  });

  it('an iframe field is a sandboxed lazy iframe when embeds are allowed', async () => {
    const html: string = await renderPage([form], { adapter, consent: () => true });

    expect(html).toMatch(/<iframe[^>]*src="https:\/\/forms\.example\.com\/f\/1"/);
    expect(html).toContain('allow-forms');
  });
});

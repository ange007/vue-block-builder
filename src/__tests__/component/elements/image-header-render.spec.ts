import { describe, it, expect } from 'vitest';
import { renderPage } from '../ssrRenderPage';

const ADAPTERS = ['native', 'bootstrap-vue3', 'tailwind-vue3'];
const imgTags = (html: string): string[] => html.match(/<img [^>]*>/g) ?? [];
const image = (main: Record<string, unknown>) => ({ identifier: 'image', data: { main } });
const sectionWith = (...children: unknown[]) => ({
  identifier: 'section',
  items: [{ identifier: 'column', items: children }]
});

describe.each(ADAPTERS)('image element, %s renderer', adapter => {
  it('an old saved image renders with its saved size, loading and alt', async () => {
    const html: string = await renderPage(
      [sectionWith(image({ src: '/a.png', alt: 'Logo', width: 120, height: 60, loading: 'eager' }))],
      { adapter }
    );
    const [img] = imgTags(html);

    expect(img).toContain('src="/a.png"');
    expect(img).toContain('alt="Logo"');
    expect(img).toContain('width="120"');
    expect(img).toContain('height="60"');
    expect(img).toContain('loading="eager"');
  });

  it('an image with no known size has no 50 x 50 placeholder', async () => {
    const html: string = await renderPage([sectionWith(image({ src: '/a.png', alt: 'x' }))], { adapter });

    expect(imgTags(html)[0]).not.toMatch(/\swidth=|\sheight=/);
  });

  it('the natural size saved with the picture is emitted', async () => {
    const html: string = await renderPage(
      [sectionWith(image({ src: '/a.png', alt: 'x', 'natural-width': 640, 'natural-height': 480 }))],
      { adapter }
    );

    expect(imgTags(html)[0]).toContain('width="640"');
    expect(imgTags(html)[0]).toContain('height="480"');
  });

  it('only the first image of the first section is eager with high priority; the rest are lazy', async () => {
    const html: string = await renderPage(
      [
        sectionWith(image({ src: '/first.png', alt: 'a' }), image({ src: '/second.png', alt: 'b' })),
        sectionWith(image({ src: '/third.png', alt: 'c' }))
      ],
      { adapter }
    );
    const [first, second, third] = imgTags(html);

    expect(first).toContain('fetchpriority="high"');
    expect(first).toContain('loading="eager"');
    expect(second).toContain('loading="lazy"');
    expect(second).not.toContain('fetchpriority');
    expect(third).toContain('loading="lazy"');
    expect(third).toContain('decoding="async"');
  });

  it('an image without alt text still has an empty alt attribute, like a decorative one', async () => {
    const html: string = await renderPage(
      [sectionWith(image({ src: '/a.png' }), image({ src: '/b.png', decorative: true }))],
      { adapter }
    );
    const [plain, decorative] = imgTags(html);

    expect(plain).toMatch(/\salt(=""|[\s>])/);
    expect(decorative).toMatch(/\salt(=""|[\s>])/); // Vue writes an empty alt as a bare attribute
  });

  it('draws the src and alt of the page language (en here)', async () => {
    const html: string = await renderPage(
      [sectionWith(image({ src: { en: '/en.png', uk: '/uk.png' }, alt: { en: 'Cat', uk: 'Кіт' } }))],
      { adapter }
    );

    expect(imgTags(html)[0]).toContain('src="/en.png"');
    expect(imgTags(html)[0]).toContain('alt="Cat"');
  });
});

describe.each(ADAPTERS)('header element, %s renderer', adapter => {
  const header = (main: Record<string, unknown>) => ({
    identifier: 'header',
    data: { main: { text: 'Title', ...main } }
  });
  const draw = async (main: Record<string, unknown>): Promise<string> =>
    renderPage([sectionWith(header(main))], { adapter });

  it('a header saved without a tag is still the h-tag of its size', async () => {
    expect(await draw({ size: 2 })).toMatch(/<h2[ >]/);
  });

  it('a chosen tag replaces the tag and the size stays the look', async () => {
    const html = await draw({ size: 1, tag: 'h2' });

    expect(html).toMatch(/<h2[ >][^<]*Title/);
    expect(html).not.toMatch(/<h1[ >]/);
  });

  it('a paragraph header keeps the size it had as a heading', async () => {
    const html = await draw({ size: 1, tag: 'p' });
    const p = html.match(/<p[^>]*>\s*Title/)?.[0] ?? '';

    expect(p).toBeTruthy();
    if (adapter !== 'tailwind-vue3') {
      expect(p).toContain('font-size:2em');
    } else {
      expect(p).toContain('tw-text-4xl');
    }
  });
});

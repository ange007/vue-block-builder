import { describe, it, expect } from 'vitest';
import { renderPage } from '../ssrRenderPage';

const ADAPTERS = ['native', 'bootstrap-vue3', 'tailwind-vue3'];
const imgTags = (html: string): string[] => html.match(/<img [^>]*>/g) ?? [];
const gallery = (images: unknown[]) => ({ identifier: 'gallery', data: { main: { images } } });
const about = (image: unknown) => ({ identifier: 'about', data: { main: { items: [{ image, title: 'T' }] } } });
const teamWith = (photo: string) => ({
  identifier: 'team',
  items: [{ identifier: 'team-member', data: { main: { photo, name: 'N' } } }]
});
const textOnly = { identifier: 'cta' };

describe.each(ADAPTERS)('images that sections and blocks draw, %s renderer', adapter => {
  it('an old saved gallery keeps its pictures, classes and alt, and gains lazy async loading without a size box', async () => {
    const html: string = await renderPage([textOnly, gallery([{ src: '/a.png', alt: 'Alpha' }, { src: '/b.png' }])], {
      adapter
    });
    const [a, b] = imgTags(html);

    expect(a).toContain('src="/a.png"');
    expect(a).toContain('alt="Alpha"');
    expect(a).toContain('loading="lazy"');
    expect(a).toContain('decoding="async"');
    expect(a).not.toMatch(/\swidth=|\sheight=/);
    expect(b).toMatch(/\salt(=""|[\s>])/);
  });

  it('a gallery picture and its alt follow the page language when they are per language', async () => {
    const html: string = await renderPage(
      [textOnly, gallery([{ src: { en: '/en.png', uk: '/uk.png' }, alt: { en: 'Cat', uk: 'Кіт' } }])],
      { adapter }
    );

    expect(imgTags(html)[0]).toContain('src="/en.png"');
    expect(imgTags(html)[0]).toContain('alt="Cat"');
  });

  it('the picture of the section that leads the page is eager with high priority, a later one is lazy', async () => {
    const lead: string = await renderPage([about('/lead.png'), textOnly], { adapter });
    const later: string = await renderPage([textOnly, about('/later.png')], { adapter });

    expect(imgTags(lead)[0]).toContain('fetchpriority="high"');
    expect(imgTags(lead)[0]).toContain('loading="eager"');
    expect(imgTags(later)[0]).toContain('loading="lazy"');
    expect(imgTags(later)[0]).not.toContain('fetchpriority');
  });

  it('a block photo is lazy and keeps its empty alt', async () => {
    const html: string = await renderPage([textOnly, teamWith('/p.png')], { adapter });
    const photo = imgTags(html).find(tag => tag.includes('/p.png')) ?? '';

    expect(photo).toContain('loading="lazy"');
    expect(photo).toMatch(/\salt(=""|[\s>])/);
  });
});

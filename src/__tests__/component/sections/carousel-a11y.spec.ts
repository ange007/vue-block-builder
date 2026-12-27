// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const AUTOPLAY_MS = 4000;

const slide = (title: string) => ({ identifier: 'slide-item', data: { main: { title, caption: '' } } });
const slider = (main: Record<string, unknown> = {}) => ({
  identifier: 'slider',
  data: { main },
  items: [slide('One'), slide('Two'), slide('Three')]
});
const testimonials = {
  identifier: 'testimonial',
  data: { main: { layout: 'slider' } },
  items: ['Ann', 'Bob'].map(author => ({ identifier: 'testimonial-item', data: { main: { author, quote: 'Good' } } }))
};

function reducedMotion(reduce: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: reduce && query.includes('prefers-reduced-motion: reduce') }))
  );
}

async function mountPage(section: Record<string, unknown>, adapter = 'native'): Promise<VueWrapper> {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(false);

  const page = mount(Render, {
    attachTo: document.body,
    global: { plugins: [pinia], mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } } },
    props: { adapter, schema: [section] }
  } as never);

  await vi.waitFor(() => expect(page.find('.pb-slider-dot').exists()).toBe(true));

  return page;
}

const currentDot = (page: VueWrapper): number =>
  page.findAll('.pb-slider-dot').findIndex(dot => dot.attributes('aria-current') === 'true');

beforeEach(() => {
  // jsdom has no layout, so it has no scrollIntoView either.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  document.documentElement.lang = '';
});

describe('carousel controls', () => {
  it.each([
    ['native', 'slider', slider()],
    ['bootstrap-vue3', 'slider', slider()],
    ['tailwind-vue3', 'slider', slider()],
    ['native', 'testimonial slider', testimonials],
    ['bootstrap-vue3', 'testimonial slider', testimonials],
    ['tailwind-vue3', 'testimonial slider', testimonials]
  ])('%s: the arrows and the dots of a %s are named for a screen reader', async (adapter, _name, section) => {
    const page = await mountPage(section, adapter);
    const count = (section.items as unknown[]).length;

    expect(page.find('.pb-slider-prev').attributes('aria-label')).toBe('Previous slide');
    expect(page.find('.pb-slider-next').attributes('aria-label')).toBe('Next slide');
    expect(page.findAll('.pb-slider-dot').map(dot => dot.attributes('aria-label'))).toEqual(
      Array.from({ length: count }, (_, idx) => `Slide ${idx + 1}`)
    );
  });

  it('the names follow the page language', async () => {
    document.documentElement.lang = 'uk';
    const page = await mountPage(slider());

    expect(page.find('.pb-slider-next').attributes('aria-label')).toBe('Наступний слайд');
  });

  it('the dot of the shown slide is marked as the current one, and it moves with the slide', async () => {
    const page = await mountPage(slider());

    expect(currentDot(page)).toBe(0);

    await page.find('.pb-slider-next').trigger('click');

    expect(currentDot(page)).toBe(1);
  });
});

describe('carousel autoplay', () => {
  it('moves to the next slide on its own when the visitor has not asked for less motion', async () => {
    vi.useFakeTimers();
    reducedMotion(false);
    const page = await mountPage(slider({ autoplay: true }));

    await vi.advanceTimersByTimeAsync(AUTOPLAY_MS);

    expect(currentDot(page)).toBe(1);
  });

  it('stays on the slide when the visitor prefers reduced motion', async () => {
    vi.useFakeTimers();
    reducedMotion(true);
    const page = await mountPage(slider({ autoplay: true }));

    await vi.advanceTimersByTimeAsync(AUTOPLAY_MS * 2);

    expect(currentDot(page)).toBe(0);
  });

  it('a visitor who prefers reduced motion is taken to a slide without the smooth scroll', async () => {
    reducedMotion(true);
    const page = await mountPage(slider());

    await page.find('.pb-slider-next').trigger('click');

    expect(Element.prototype.scrollIntoView).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'auto' }));
  });
});

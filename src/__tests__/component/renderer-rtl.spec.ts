// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { compile } from 'sass';

import Render from '../../views/Render.vue';
import { usePageBuilderStore } from '../../store/usePageBuilderStore';
import { directionOfLocale } from '../../utils/textDirection';

const slide = (title: string) => ({ identifier: 'slide-item', data: { main: { title, caption: '' } } });
const slider = { identifier: 'slider', items: [slide('One'), slide('Two')] };
const featureRow = {
  identifier: 'feature-rows',
  items: [{ identifier: 'feature-row', data: { main: { title: 'T', cta: { text: 'More', url: '/more' } } } }]
};

async function mountPage(
  section: Record<string, unknown>,
  props: Record<string, unknown> = {},
  locale = 'en'
): Promise<VueWrapper> {
  const pinia = createPinia();

  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(false);

  const page = mount(Render, {
    global: { plugins: [pinia], mocks: { $i18n: { locale, fallbackLocale: 'en' } } },
    props: { schema: [section], ...props }
  } as never);

  await vi.waitFor(() => expect(page.find('.pb-render section').exists()).toBe(true), { timeout: 5000 });

  return page;
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('renderer text direction', () => {
  it.each([
    ['ar', 'rtl'],
    ['he-IL', 'rtl'],
    ['fa', 'rtl'],
    ['ur_PK', 'rtl']
  ])('a page in %s is drawn %s', async (locale, dir) => {
    const page = await mountPage(slider, {}, locale);

    expect(page.find('.pb-render').attributes('dir')).toBe(dir);
  });

  it.each(['en', 'uk', 'de-DE'])('a page in %s sets no direction of its own', async locale => {
    const page = await mountPage(slider, {}, locale);

    expect(page.find('.pb-render').attributes('dir') !== undefined).toBe(false);
  });

  it('the host can force a direction over the one the language gives', async () => {
    const forcedLtr = await mountPage(slider, { dir: 'ltr' }, 'ar');
    const forcedRtl = await mountPage(slider, { dir: 'rtl' }, 'en');

    expect(forcedLtr.find('.pb-render').attributes('dir')).toBe('ltr');
    expect(forcedRtl.find('.pb-render').attributes('dir')).toBe('rtl');
  });

  it('a value that is not a direction is ignored', async () => {
    const page = await mountPage(slider, { dir: 'sideways' }, 'ar');

    expect(page.find('.pb-render').attributes('dir')).toBe('rtl');
  });

  it('the language rule covers ar, he, fa and ur only', () => {
    expect(['ar', 'he', 'fa', 'ur', 'en', 'uk', 'zh', ''].map(directionOfLocale)).toEqual([
      'rtl',
      'rtl',
      'rtl',
      'rtl',
      'ltr',
      'ltr',
      'ltr',
      'ltr'
    ]);
  });
});

describe('logical placement of directional parts, in every render set', () => {
  it('tailwind: the slider arrows sit by start and end, not left and right', async () => {
    const page = await mountPage(slider, { adapter: 'tailwind-vue3' });

    await vi.waitFor(() => expect(page.find('.pb-slider-prev').exists()).toBe(true), { timeout: 5000 });

    expect(page.find('.pb-slider-prev').classes()).toContain('tw-start-2');
    expect(page.find('.pb-slider-next').classes()).toContain('tw-end-2');
    expect(page.html()).not.toMatch(/tw-(left|right)-2/);
  });

  it('tailwind: the timeline line is placed with a logical offset', async () => {
    const timeline = {
      identifier: 'timeline',
      items: [{ identifier: 'timeline-item', data: { main: { title: 'A' } } }]
    };
    const page = await mountPage(timeline, { adapter: 'tailwind-vue3' });
    const line = page.find('.pb-render [aria-hidden="true"][style]');

    expect(line.attributes('style')).toContain('inset-inline-start: 19px');
    expect(line.attributes('style')).not.toMatch(/(^|[ ;])left:/);
  });

  it('bootstrap: the arrow after a feature link is marked to mirror', async () => {
    const page = await mountPage(featureRow, { adapter: 'bootstrap-vue3' });

    await vi.waitFor(() => expect(page.find('.pb-feature-row a i.bi-arrow-right').exists()).toBe(true), {
      timeout: 5000
    });

    expect(page.find('.pb-feature-row a i.bi-arrow-right').classes()).toContain('pb-dir-icon');
  });
});

describe('right-to-left stylesheet', () => {
  const css = compile('src/style/render.scss', {
    loadPaths: ['src'],
    quietDeps: true,
    logger: { warn() {}, debug() {} }
  }).css;
  const rule = (selector: string): string =>
    css
      .split('}')
      .map(b => b.replace(/\s+/g, ' '))
      .filter(b => b.includes(selector))
      .join(' | ');

  it('mirrors the slider arrows and keeps them centred vertically', () => {
    const block = rule('[dir=rtl] .pb-slider-prev');

    expect(block).toContain('scaleX(-1)');
    expect(block).toContain('translateY(-50%)');
  });

  it('mirrors a marked direction icon', () => {
    expect(rule('[dir=rtl] .pb-dir-icon')).toContain('scaleX(-1)');
  });

  it('places the native slider arrows with logical offsets', () => {
    expect(rule('.pb-render .pb-slider-prev')).toContain('inset-inline-start');
    expect(rule('.pb-render .pb-slider-next')).toContain('inset-inline-end');
  });

  it('aligns the end-aligned section content to the end of the line, not to the right', () => {
    expect(rule('.pb-section-align--end')).toContain('text-align: end');
  });
});

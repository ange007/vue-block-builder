import { describe, test, expect, beforeEach, vi } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';

// Break SFC import chain in node env
vi.mock('../../../usePageBuilder', () => ({
  default: () => ({
    getComponent: () => undefined,
    getElementComponents: () => [],
    getSectionComponents: () => [],
    getBlockComponents: () => []
  })
}));

vi.mock('../../../sections/render/About.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Statistics.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Cards.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/VerticalCards.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/CardsRow.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Faq.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Slider.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Price.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/AboutEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/StatisticsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/CardsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/VerticalCardsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/CardsRowEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/FaqEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/SliderEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/PriceEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/FaqItem.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/PriceCard.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/SlideItem.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/FaqItemEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/PriceCardEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/SlideItemEdit.vue', () => ({ default: {} }));

import About from '../../../sections/About';
import Statistics from '../../../sections/Statistics';
import Cards from '../../../sections/Cards';
import VerticalCards from '../../../sections/VerticalCards';
import CardsRow from '../../../sections/CardsRow';
import Faq from '../../../sections/Faq';
import Slider from '../../../sections/Slider';
import Price from '../../../sections/Price';

beforeEach(() => {
  clearRegistry();
  registerPlugin({
    name: 'test:sections',
    sections: [About, Statistics, Cards, VerticalCards, CardsRow, Faq, Slider, Price] as any[]
  });
});

describe.each([
  ['About', About],
  ['Statistics', Statistics],
  ['Cards', Cards],
  ['VerticalCards', VerticalCards],
  ['CardsRow', CardsRow],
  ['Faq', Faq],
  ['Slider', Slider],
  ['Price', Price]
] as const)('%s — BaseSection inheritance', (_name, Section) => {
  test('Main tab includes inherited size + min-height', () => {
    const sec = new (Section as any)();
    const options = sec.getEditOptionsMainTab();
    const keys = options.map((i: any) => i.key);

    expect(keys).toContain('size');
    expect(keys).toContain('min-height');
  });

  test('Additional tab includes bg-image/bg-size/bg-position in style section', () => {
    const sec = new (Section as any)();
    const tabs = sec.getEditOptionsAdditionalTab() as any[];
    const styleSection = tabs.find((t: any) => t.key === 'style');

    expect(styleSection).toBeTruthy();
    const styleKeys = styleSection.inputs.map((i: any) => i.key);

    expect(styleKeys).toContain('bg-image');
    expect(styleKeys).toContain('bg-size');
    expect(styleKeys).toContain('bg-position');
  });
});

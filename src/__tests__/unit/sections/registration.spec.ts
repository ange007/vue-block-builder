import { describe, test, expect, vi } from 'vitest';

// usePageBuilder imports all elements/sections/blocks (side-effect registrations with Vue SFCs).
// Mock it at module level to break that import chain in node env.
vi.mock('../../../usePageBuilder', () => ({
  default: () => ({
    getComponent: () => undefined,
    getElementComponents: () => [],
    getSectionComponents: () => [],
    getBlockComponents: () => []
  })
}));

// Mock all .vue imports to avoid SFC compilation in node env
vi.mock('../../../sections/render/Hero.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Cta.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Cards.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/VerticalCards.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/About.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Faq.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Price.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Statistics.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/Slider.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/HeroEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/CtaEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/CardsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/VerticalCardsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/AboutEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/FaqEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/PriceEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/StatisticsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/SliderEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/FaqItem.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/PriceCard.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/SlideItem.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/FaqItemEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/PriceCardEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/SlideItemEdit.vue', () => ({ default: {} }));

import Hero from '../../../sections/Hero';
import Cta from '../../../sections/Cta';
import Cards from '../../../sections/Cards';
import VerticalCards from '../../../sections/VerticalCards';
import About from '../../../sections/About';
import Faq from '../../../sections/Faq';
import Price from '../../../sections/Price';
import Statistics from '../../../sections/Statistics';
import Slider from '../../../sections/Slider';
import FaqItem from '../../../blocks/FaqItem';
import PriceCard from '../../../blocks/PriceCard';
import SlideItem from '../../../blocks/SlideItem';

describe('section identifiers', () => {
  test.each([
    [Hero, 'hero'],
    [Cta, 'cta'],
    [Cards, 'cards'],
    [VerticalCards, 'vertical-cards'],
    [About, 'about'],
    [Faq, 'faq'],
    [Price, 'price'],
    [Statistics, 'statistics'],
    [Slider, 'slider']
  ])('%s._identifier === %s', (Cls, id) => {
    expect((Cls as any)._identifier).toBe(id);
  });
});

describe('child block identifiers', () => {
  test.each([
    [FaqItem, 'faq-item'],
    [PriceCard, 'price-card'],
    [SlideItem, 'slide-item']
  ])('%s._identifier === %s', (Cls, id) => {
    expect((Cls as any)._identifier).toBe(id);
  });
});

describe('canBeInserted', () => {
  test('sections can be inserted', () => {
    for (const Cls of [Hero, Cta, Cards, VerticalCards, About, Faq, Price, Statistics, Slider]) {
      expect(new (Cls as any)().canBeInserted()).toBe(true);
    }
  });

  test('child blocks cannot be directly inserted', () => {
    for (const Cls of [FaqItem, PriceCard, SlideItem]) {
      expect(new (Cls as any)().canBeInserted()).toBe(false);
    }
  });
});

describe('getEditOptionsMainTab', () => {
  test('all sections return non-empty array', () => {
    for (const Cls of [Hero, Cta, Cards, VerticalCards, About, Faq, Price, Statistics, Slider]) {
      const opts = new (Cls as any)().getEditOptionsMainTab();

      expect(Array.isArray(opts)).toBe(true);
      expect(opts.length).toBeGreaterThan(0);
    }
  });

  test('all child blocks return non-empty array', () => {
    for (const Cls of [FaqItem, PriceCard, SlideItem]) {
      const opts = new (Cls as any)().getEditOptionsMainTab();

      expect(Array.isArray(opts)).toBe(true);
      expect(opts.length).toBeGreaterThan(0);
    }
  });
});

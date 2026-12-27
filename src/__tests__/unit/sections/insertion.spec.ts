import { describe, test, expect, beforeEach, vi } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';

// Mock usePageBuilder to break SFC import chain, but delegate to real PluginRegistry
vi.mock('../../../usePageBuilder', async () => {
  const { getRegisteredBlock, listByCategory } = await import('../../../core/PluginRegistry');

  return {
    default: () => ({
      getComponent: (key: string) => getRegisteredBlock(key),
      getElementComponents: () => listByCategory('element'),
      getSectionComponents: () => listByCategory('section').filter((Cls: any) => Cls._canBeInserted === true),
      getBlockComponents: () => listByCategory('block')
    })
  };
});

// Mock all Vue SFCs
vi.mock('../../../sections/render/Hero.vue', () => ({ default: { name: 'HeroRender' } }));
vi.mock('../../../sections/render/Cta.vue', () => ({ default: { name: 'CtaRender' } }));
vi.mock('../../../sections/render/Cards.vue', () => ({ default: { name: 'CardsRender' } }));
vi.mock('../../../sections/render/VerticalCards.vue', () => ({ default: { name: 'VerticalCardsRender' } }));
vi.mock('../../../sections/render/About.vue', () => ({ default: { name: 'AboutRender' } }));
vi.mock('../../../sections/render/Faq.vue', () => ({ default: { name: 'FaqRender' } }));
vi.mock('../../../sections/render/Price.vue', () => ({ default: { name: 'PriceRender' } }));
vi.mock('../../../sections/render/Statistics.vue', () => ({ default: { name: 'StatisticsRender' } }));
vi.mock('../../../sections/render/Slider.vue', () => ({ default: { name: 'SliderRender' } }));
vi.mock('../../../sections/render/Section.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/SectionCard.vue', () => ({ default: {} }));
vi.mock('../../../sections/render/CardsRow.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/HeroEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/CtaEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/CardsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/VerticalCardsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/AboutEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/FaqEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/PriceEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/StatisticsEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/SliderEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/SectionEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/SectionCardEdit.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/CardsRowEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/Card.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/FaqItem.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/PriceCard.vue', () => ({ default: {} }));
vi.mock('../../../blocks/render/SlideItem.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/CardEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/FaqItemEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/PriceCardEdit.vue', () => ({ default: {} }));
vi.mock('../../../blocks/edit/SlideItemEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Column.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Text.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Image.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Button.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Header.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/ColumnEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/TextEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/ImageEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/ButtonEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/HeaderEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/BaseEditElement.vue', () => ({ default: {} }));

import { SchemaElementList } from '../../../core/SchemaParser';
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

const LANDING_SECTIONS = [
  [Hero, 'hero'],
  [Cta, 'cta'],
  [Cards, 'cards'],
  [VerticalCards, 'vertical-cards'],
  [About, 'about'],
  [Faq, 'faq'],
  [Price, 'price'],
  [Statistics, 'statistics'],
  [Slider, 'slider']
] as const;

beforeEach(() => {
  clearRegistry();
  registerPlugin({
    name: 'test:sections',
    sections: [Hero, Cta, Cards, VerticalCards, About, Faq, Price, Statistics, Slider] as any[]
  });
  registerPlugin({
    name: 'test:blocks',
    blocks: [FaqItem, PriceCard, SlideItem] as any[]
  });
});

describe('SchemaElementList.addByName — landing sections', () => {
  test.each(LANDING_SECTIONS)('addByName("%s") creates correct instance', (Cls, identifier) => {
    const list = new SchemaElementList(null);
    const item = list.addByName(identifier);

    expect(item).toBeDefined();
    expect(item).toBeInstanceOf(Cls);
    expect(item.getIdentifier()).toBe(identifier);
    expect(list.count()).toBe(1);
  });
});

describe('canBeInserted static flag', () => {
  test.each(LANDING_SECTIONS)('%s._canBeInserted is true', Cls => {
    expect((Cls as any)._canBeInserted).toBe(true);
  });

  test('getSectionComponents filters to only insertable sections', async () => {
    const { default: usePageBuilder } = await import('../../../usePageBuilder');
    const { getSectionComponents } = usePageBuilder();
    const sections = getSectionComponents();

    expect(sections.length).toBe(9);
    for (const Cls of sections) {
      expect((Cls as any)._canBeInserted).toBe(true);
    }
  });
});

describe('getItemsCount', () => {
  test('returns numeric count, not undefined', () => {
    const list = new SchemaElementList(null);
    const faq = list.addBySchema({ identifier: 'faq', items: [] });

    expect(typeof faq.getItemsCount()).toBe('number');
    expect(faq.getItemsCount()).toBe(0);
  });

  test('updates when children are added', () => {
    const list = new SchemaElementList(null);
    const faq = list.addBySchema({ identifier: 'faq', items: [] });

    faq.getItems().addByName('faq-item');
    expect(faq.getItemsCount()).toBe(1);

    faq.getItems().addByName('faq-item');
    expect(faq.getItemsCount()).toBe(2);
  });
});

describe('child block insertion', () => {
  // Sections without explicit schema auto-fill from getDefaultSchema().
  // Pass `{ items: [] }` to start empty when verifying single-add behavior.
  test('FaqItem can be added to Faq', () => {
    const list = new SchemaElementList(null);
    const faq = list.addBySchema({ identifier: 'faq', items: [] });

    faq.getItems().addByName('faq-item');

    expect(faq.getItems().count()).toBe(1);
    expect(faq.getItems().list()[0]).toBeInstanceOf(FaqItem);
  });

  test('PriceCard can be added to Price', () => {
    const list = new SchemaElementList(null);
    const price = list.addBySchema({ identifier: 'price', items: [] });

    price.getItems().addByName('price-card');
    price.getItems().addByName('price-card');

    expect(price.getItems().count()).toBe(2);
  });

  test('SlideItem can be added to Slider', () => {
    const list = new SchemaElementList(null);
    const slider = list.addBySchema({ identifier: 'slider', items: [] });

    slider.getItems().addByName('slide-item');

    expect(slider.getItems().count()).toBe(1);
    expect(slider.getItems().list()[0]).toBeInstanceOf(SlideItem);
  });

  test('Faq pre-fills with 3 default questions when no schema provided', () => {
    const list = new SchemaElementList(null);
    const faq = list.addByName('faq');

    expect(faq.getItems().count()).toBe(3);
  });
});

describe('serialization round-trip', () => {
  test('Hero saves and restores data', () => {
    const list = new SchemaElementList(null);
    const hero = list.addByName('hero');

    hero.setData({
      main: { layout: 'centered', title: { en: 'Test Hero', uk: 'Тест' } }
    });

    const obj = hero.toObject(true) as any;

    expect(obj.identifier).toBe('hero');
    expect(obj.data.main.layout).toBe('centered');
    expect(obj.data.main.title.en).toBe('Test Hero');

    // Re-parse from serialized form
    const list2 = new SchemaElementList(null);
    const hero2 = list2.addBySchema(obj);

    expect(hero2.getIdentifier()).toBe('hero');
    expect(hero2.getData('main.layout')).toBe('centered');
    expect(hero2.getData('main.title.en')).toBe('Test Hero');
  });

  test('Faq preserves child blocks on round-trip', () => {
    const list = new SchemaElementList(null);
    const faq = list.addBySchema({ identifier: 'faq', items: [] });

    faq.getItems().addByName('faq-item');
    const faqItem = faq.getItems().list()[0];

    faqItem.setData({ main: { question: { en: 'Q1?' } } });

    const obj = faq.toObject(true) as any;

    expect(obj.items).toHaveLength(1);
    expect(obj.items[0].identifier).toBe('faq-item');

    const list2 = new SchemaElementList(null);
    const faq2 = list2.addBySchema(obj);

    expect(faq2.getItems().count()).toBe(1);
    expect(faq2.getItems().list()[0].getData('main.question.en')).toBe('Q1?');
  });

  test('multiple sections in root list', () => {
    const list = new SchemaElementList(null);

    list.addByName('hero');
    list.addByName('faq');
    list.addByName('cta');

    expect(list.count()).toBe(3);

    const arr = list.toArray() as any[];

    expect(arr[0].identifier).toBe('hero');
    expect(arr[1].identifier).toBe('faq');
    expect(arr[2].identifier).toBe('cta');

    // Parse back
    const list2 = new SchemaElementList(null);

    list2.parse(arr);
    expect(list2.count()).toBe(3);
    expect(list2.list()[0].getIdentifier()).toBe('hero');
  });
});

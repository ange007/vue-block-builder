// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

// Simple string-based adapter — avoids vue-demi h() context issues in jsdom tests
const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: {
    button: 'button',
    buttonGroup: 'div',
    dropdown: 'div',
    dropdownItem: 'button',
    dropdownDivider: 'hr',
    card: 'div',
    cardBody: 'div',
    cardText: 'p',
    modal: 'div',
    tabs: 'div',
    tab: 'div',
    icon: 'span',
    link: 'a',
    tooltip: 'span',
    sidebar: 'div',
    row: 'div',
    col: 'div',
    container: 'div',
    avatar: 'div',
    badge: 'span',
    listGroup: 'ul',
    listGroupItem: 'li'
  }
};

// Mock useUIAdapter to bypass inject() which breaks in tests
vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (key: string) => (_testAdapter.components as any)[key]
}));

import HeroRender from '../../../sections/render/bootstrap/Hero.vue';
import CtaRender from '../../../sections/render/bootstrap/Cta.vue';
import CardsRender from '../../../sections/render/bootstrap/Cards.vue';
import AboutRender from '../../../sections/render/bootstrap/About.vue';
import StatisticsRender from '../../../sections/render/bootstrap/Statistics.vue';
import FaqRender from '../../../sections/render/bootstrap/Faq.vue';
import SliderRender from '../../../sections/render/bootstrap/Slider.vue';
import VerticalCardsRender from '../../../sections/render/bootstrap/VerticalCards.vue';
import PriceRender from '../../../sections/render/bootstrap/Price.vue';

/** Minimal element stub satisfying IBaseElement interface for render tests */
function makeElement(data: Record<string, any> = {}, children: any[] = []) {
  const element = {
    _data: { main: {}, additional: {}, ...data },
    _items: children,
    view: null,
    initForView(v: any) {
      this.view = v;

      return this;
    },
    getData(key: string, def?: any) {
      const parts = key.split('.');
      let val: any = this._data;

      for (const p of parts) {
        val = val?.[p];
      }

      return val ?? def;
    },
    getMultiLangData(key: string, def?: any) {
      const val = this.getData(key, def);

      if (val && typeof val === 'object') {
        return val['en'] ?? val['uk'] ?? def;
      }

      return val ?? def;
    },
    readStyles() {
      return {};
    },
    getItems() {
      return {
        list: () => this._items,
        count: () => this._items.length
      };
    },
    getItemsCount() {
      return this._items.length;
    },
    getId() {
      return 'test-id';
    },
    getIndex() {
      return 1;
    },
    getIdentifier() {
      return 'test';
    },
    canBeSelected() {
      return true;
    },
    getProp() {
      return undefined;
    }
  };

  return element;
}

function mountSection(component: any, elementData: Record<string, any> = {}, children: any[] = []) {
  setActivePinia(createPinia());

  return mount(component, {
    mocks: {
      $i18n: { locale: 'en', fallbackLocale: 'en' }
    },
    propsData: {
      id: 'test-id',
      element: makeElement(elementData, children)
    }
  });
}

describe('Hero render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(HeroRender);

    expect(wrapper.find('section.pb-hero').exists()).toBe(true);
  });
});

describe('CTA render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(CtaRender);

    expect(wrapper.find('section.pb-cta').exists()).toBe(true);
  });
});

describe('Cards render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(CardsRender);

    expect(wrapper.find('section.pb-cards-section').exists()).toBe(true);
  });

  test('shows title when provided', () => {
    const wrapper = mountSection(CardsRender, {
      main: { title: { en: 'Our Features' } }
    });

    expect(wrapper.find('.pb-section-title').exists()).toBe(true);
    expect(wrapper.text()).toContain('Our Features');
  });

  test('gap=16 applies gutter style on grid row', () => {
    const wrapper = mountSection(CardsRender, {
      main: { gap: 16 }
    });

    expect(wrapper.html()).toContain('--bs-gutter');
  });

  test('columns=2 produces cells with cols=6', () => {
    const child = {
      getId: () => 'card-1',
      getRenderTemplate: () => ({
        template: '<div class="pb-card">Card</div>'
      })
    };
    const wrapper = mountSection(CardsRender, { main: { columns: 2 } }, [child]);

    expect(wrapper.find('section').exists()).toBe(true);
    // Adapter wraps :cols → col class via NativeCol; test stub leaves it as attr.
    expect(wrapper.html()).toContain('cols="6"');
  });
});

describe('About render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(AboutRender);

    expect(wrapper.find('section.pb-about-section').exists()).toBe(true);
  });

  test('renders item when title provided', () => {
    const wrapper = mountSection(AboutRender, {
      main: { items: [{ title: { en: 'Feature Title' } }] }
    });

    expect(wrapper.find('h3').exists()).toBe(true);
    expect(wrapper.text()).toContain('Feature Title');
  });

  test('skips item when empty', () => {
    const wrapper = mountSection(AboutRender, { main: {} });

    expect(wrapper.findAll('h3').length).toBe(0);
  });

  test('gap=24 applies inline gap style on row', () => {
    const wrapper = mountSection(AboutRender, {
      main: { gap: 24, items: [{ title: { en: 'X' } }] }
    });

    expect(wrapper.html()).toContain('gap: 24px');
  });

  test('image-position-alternate=false keeps all items in same direction', () => {
    const wrapper = mountSection(AboutRender, {
      main: {
        'image-position-alternate': false,
        items: [
          { title: { en: 'A' }, image: '/a.jpg' },
          { title: { en: 'B' }, image: '/b.jpg' }
        ]
      }
    });

    expect(wrapper.html()).not.toContain('flex-row-reverse');
  });
});

describe('Statistics render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(StatisticsRender);

    expect(wrapper.find('section.pb-statistics-section').exists()).toBe(true);
  });

  test('renders stat card when value present', () => {
    const wrapper = mountSection(StatisticsRender, {
      main: { stats: [{ value: '99%', label: { en: 'Uptime' } }] }
    });

    expect(wrapper.find('.pb-stat-value').exists()).toBe(true);
    expect(wrapper.text()).toContain('99%');
    expect(wrapper.text()).toContain('Uptime');
  });

  test('skips stat when value empty', () => {
    const wrapper = mountSection(StatisticsRender, { main: {} });

    expect(wrapper.find('.pb-stat-value').exists()).toBe(false);
  });

  test('columns=2 applies cols=6 to stat cells (BS)', () => {
    const wrapper = mountSection(StatisticsRender, {
      main: {
        columns: 2,
        stats: [
          { value: '1', label: { en: 'A' } },
          { value: '2', label: { en: 'B' } }
        ]
      }
    });

    expect(wrapper.html()).toContain('cols="6"');
  });

  test('card-variant=outline applies pb-stat-card--outline class', () => {
    const wrapper = mountSection(StatisticsRender, {
      main: {
        'card-variant': 'outline',
        stats: [{ value: '99%', label: { en: 'Up' } }]
      }
    });

    expect(wrapper.html()).toContain('pb-stat-card--outline');
  });
});

describe('FAQ render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(FaqRender);

    expect(wrapper.find('section.pb-faq-section').exists()).toBe(true);
  });

  test('renders child FaqItem stubs', () => {
    const child = {
      getId: () => 'child-1',
      getRenderTemplate: () => ({
        template: '<details><summary>Q</summary><p>A</p></details>'
      })
    };
    const wrapper = mountSection(FaqRender, {}, [child]);

    expect(wrapper.find('details').exists()).toBe(true);
  });

  test('variant=flush applies pb-faq-list--flush class', () => {
    const wrapper = mountSection(FaqRender, { main: { variant: 'flush' } });

    expect(wrapper.html()).toContain('pb-faq-list--flush');
  });

  test('accordion-mode=single sets data attribute on wrapper', () => {
    const wrapper = mountSection(FaqRender, { main: { 'accordion-mode': 'single' } });

    expect(wrapper.html()).toContain('data-accordion-mode="single"');
  });
});

describe('VerticalCards render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(VerticalCardsRender);

    expect(wrapper.find('section').exists()).toBe(true);
  });

  test('divider=true adds pb-vc-divider class to items (except last)', () => {
    const child1 = {
      getId: () => 'v-1',
      getRenderTemplate: () => ({ template: '<div></div>' })
    };
    const child2 = {
      getId: () => 'v-2',
      getRenderTemplate: () => ({ template: '<div></div>' })
    };
    const wrapper = mountSection(VerticalCardsRender, { main: { divider: true } }, [child1, child2]);

    expect(wrapper.html()).toContain('pb-vc-divider');
  });
});

describe('Slider render', () => {
  test('renders section element', () => {
    const wrapper = mountSection(SliderRender);

    expect(wrapper.find('section.pb-slider-section').exists()).toBe(true);
  });

  test('renders child SlideItem stubs', () => {
    const child = {
      getId: () => 'slide-1',
      getRenderTemplate: () => ({
        template: '<div class="slide">Slide</div>'
      })
    };
    const wrapper = mountSection(SliderRender, {}, [child]);

    expect(wrapper.find('.slide').exists()).toBe(true);
  });

  test('arrows=true renders prev and next buttons', () => {
    const wrapper = mountSection(SliderRender, { main: { arrows: true } });

    expect(wrapper.find('.pb-slider-prev').exists()).toBe(true);
    expect(wrapper.find('.pb-slider-next').exists()).toBe(true);
  });

  test('arrows=false hides prev/next buttons', () => {
    const wrapper = mountSection(SliderRender, { main: { arrows: false } });

    expect(wrapper.find('.pb-slider-prev').exists()).toBe(false);
  });

  test('dots=true with children renders dot indicators', () => {
    const child1 = { getId: () => 's-1', getRenderTemplate: () => ({ template: '<div></div>' }) };
    const child2 = { getId: () => 's-2', getRenderTemplate: () => ({ template: '<div></div>' }) };
    const wrapper = mountSection(SliderRender, { main: { dots: true } }, [child1, child2]);

    expect(wrapper.findAll('.pb-slider-dot').length).toBe(2);
  });
});

describe('Price render', () => {
  test('highlight-popular=true adds scale class to popular child', () => {
    const popularChild = {
      getId: () => 'p-1',
      getData: (_key: string, def: any) => (_key === 'main.popular' ? true : def),
      getRenderTemplate: () => ({ template: '<div class="price-card"></div>' })
    };
    const wrapper = mountSection(PriceRender, { main: { 'highlight-popular': true } }, [popularChild]);

    expect(wrapper.html()).toContain('pb-price-popular');
  });
});

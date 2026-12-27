// @vitest-environment jsdom
import { describe, test, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import SectionTitleComponent from '../../../sections/render/SectionTitle.vue';
import BaseSection from '../../../core/BaseSection';

// @vue/test-utils v1 types mount() against `ExtendedVue`, so a Vue 3
// `DefineComponent` doesn't match any overload. Mount through an untyped handle —
// the same `component: any` approach render.spec.ts uses — so the runtime check
// runs without a type error.
const SectionTitle: any = SectionTitleComponent;

/**
 * A minimal section with a `title` field (like Cards/Faq/Testimonial have in
 * their `getSectionSpecificOptions`) — used to check the BaseSection settings
 * schema, where the `title-tag` select must sit beside it.
 */
class TestSection extends BaseSection {
  static _identifier = 'test-section-title-tag';

  protected getSectionSpecificOptions(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'title', label: 'Title', multiLang: true },
      { type: 'text', key: 'subtitle', label: 'Subtitle', multiLang: true }
    ];
  }
}

describe('SectionTitle partial', () => {
  test('renders html inside an <h2 class="pb-section-title"> by default', () => {
    const wrapper = mount(SectionTitle, {
      propsData: { html: '<em>Our Features</em>' }
    });

    const h2 = wrapper.find('h2.pb-section-title');

    expect(h2.exists()).toBe(true);
    expect(h2.html()).toContain('<em>Our Features</em>');
    expect(wrapper.find('h1,h3,h4,h5,h6').exists()).toBe(false);
  });

  test('renders inside <h3> when tag "h3" is given', () => {
    const wrapper = mount(SectionTitle, {
      propsData: { html: 'Our Features', tag: 'h3' }
    });

    const h3 = wrapper.find('h3.pb-section-title');

    expect(h3.exists()).toBe(true);
    expect(h3.text()).toBe('Our Features');
    expect(wrapper.find('h2').exists()).toBe(false);
  });

  test.each(['h1', 'h4', 'h6'])('renders inside <%s> when tag %s is given', tag => {
    const wrapper = mount(SectionTitle, {
      propsData: { html: 'Heading', tag }
    });

    expect(wrapper.find(`${tag}.pb-section-title`).exists()).toBe(true);
  });

  test.each(['', 'h7', 'div', 'section', '<script>', 'h2 onmouseover=x'])('falls back to h2 for tag %p', tag => {
    const wrapper = mount(SectionTitle, {
      propsData: { html: 'Heading', tag }
    });

    expect(wrapper.find('h2.pb-section-title').exists()).toBe(true);
    expect(wrapper.find('h1,h3,h4,h5,h6,div,section').exists()).toBe(false);
  });
});

describe('BaseSection settings schema — title-tag', () => {
  test('offers a title-tag select (h1-h6, default h2) beside the section title field', () => {
    const sec = new TestSection(undefined, {});
    const inputs = sec.getEditOptionsMainTab() as any[];
    const title = inputs.find((i: any) => i.key === 'title');
    const titleTag = inputs.find((i: any) => i.key === 'title-tag');

    expect(title).toBeTruthy();
    expect(titleTag).toBeTruthy();
    expect(titleTag.type).toBe('select');
    expect(titleTag.value).toBe('h2');
    expect(Object.keys(titleTag.items).sort()).toEqual(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
    // Lives in the section's common options — ahead of every section-specific field,
    // i.e. above the section's own `title` field in the settings tab.
    expect(inputs.indexOf(titleTag)).toBeLessThan(inputs.indexOf(title));
  });
});

import { defineComponent, h, defineAsyncComponent } from 'vue';

import type { UIAdapter } from '../base/UIAdapter';
import { createEmptyTemplates } from '../base/UIAdapter';
import { TAILWIND_THEME_TOKENS } from '../base/theme-tokens';

const NativeButton = {
  props: { variant: String, size: String },
  setup(props: any, { slots }: any) {
    return () => {
      const size = props.size ?? 'md';
      const sizeClass =
        size === 'sm'
          ? 'tw-px-3 tw-py-1.5 tw-text-xs'
          : size === 'lg'
            ? 'tw-px-6 tw-py-3 tw-text-base'
            : 'tw-px-4 tw-py-2 tw-text-sm';
      const variantClass =
        props.variant === 'primary'
          ? 'tw-bg-[var(--pb-color-primary,#2563eb)] tw-text-white hover:tw-opacity-90'
          : props.variant === 'warning'
            ? 'tw-bg-[var(--pb-color-warning,#f59e0b)] tw-text-white hover:tw-opacity-90'
            : props.variant === 'danger'
              ? 'tw-bg-[var(--pb-color-danger,#dc2626)] tw-text-white hover:tw-opacity-90'
              : props.variant === 'success'
                ? 'tw-bg-[var(--pb-color-success,#16a34a)] tw-text-white hover:tw-opacity-90'
                : 'tw-bg-white tw-border tw-border-gray-300 tw-text-gray-700 hover:tw-bg-gray-50';

      return h(
        'button',
        {
          type: 'button',
          class: ['tw-inline-flex tw-items-center tw-rounded tw-font-medium', sizeClass, variantClass]
        },
        slots.default?.()
      );
    };
  }
};

// Caller attrs (class, style, aria-*) fall through onto the single root and merge with the tailwind classes;
// spreading them into the props would let a caller `class` replace the look.
const wrapDiv = (cls: string) => ({
  setup(_: any, { slots }: any) {
    return () => h('div', { class: cls }, slots.default?.());
  }
});

const wrapSpan = (cls: string) => ({
  setup(_: any, { slots }: any) {
    return () => h('span', { class: cls }, slots.default?.());
  }
});

// `fluid` is the bootstrap container's prop: a full-width box instead of the centred one.
const NativeContainer = {
  props: { fluid: { type: [Boolean, String], default: false } },
  setup(props: any, { slots }: any) {
    return () =>
      h(
        'div',
        { class: props.fluid === false ? 'tw-container tw-mx-auto tw-px-4' : 'tw-w-full tw-px-4' },
        slots.default?.()
      );
  }
};

// Icons are Bootstrap Icons glyphs, as in the bootstrap adapter (the host loads the icon font).
const TwIcon = defineComponent({
  name: 'TwIcon',
  props: {
    icon: { type: String, default: '' },
    size: { type: [String, Number], default: undefined }
  },
  setup(props) {
    return () => {
      const style = props.size ? { fontSize: typeof props.size === 'number' ? `${props.size}px` : props.size } : {};

      return h('i', { class: ['bi', `bi-${props.icon}`], 'aria-hidden': 'true', style } as any);
    };
  }
});

// Container-query flex grid via pb-col-*; tw-col-span-* (grid+viewport) dropped.
const NativeCol = {
  props: { cols: [String, Number] },
  setup(props: any, { slots }: any) {
    return () => {
      const cols = props.cols ?? 12;

      return h('div', { class: [`pb-col-md-${cols}`, 'pb-col-12'] }, slots.default?.());
    };
  }
};

/**
 * Tailwind adapter (still published as experimental: it is not in the adapter conformance spec).
 *
 * Every built-in section, block and element has a Tailwind render template, and the section templates
 * draw the same root as the Bootstrap ones: `pb-section`, `readClasses()` (preset, hide-on, animation, hover)
 * and `readAttrs()` (anchor, dividers). Brand colours read the `--pb-color-*` tokens.
 *
 * The behaviour-heavy components below (dropdown, modal, sidebar, tabs, tooltip, collapse, form inputs) are
 * named as bootstrap-vue-next strings ('BModal', 'BOffcanvas', ...) and resolve only if the host registers
 * them under that name. A host that renders pages only (no editor) never meets them.
 */
export function createTailwindVue3Adapter(): UIAdapter {
  return {
    name: 'tailwind-vue3',
    vueVersion: 3,
    components: {
      button: NativeButton,
      buttonGroup: wrapDiv('tw-inline-flex tw-rounded tw-shadow-sm'),
      card: wrapDiv('tw-bg-white tw-rounded-lg tw-shadow tw-border tw-border-gray-100'),
      cardBody: wrapDiv('tw-p-4'),
      cardText: {
        setup:
          (_: any, { slots }: any) =>
          () =>
            h('p', { class: 'tw-text-[var(--pb-color-muted,#6b7280)]' }, slots.default?.())
      },
      // Behavior-heavy components: keep bootstrap-vue-next (focus trap, ARIA).
      dropdown: 'BDropdown',
      dropdownItem: 'BDropdownItem',
      dropdownDivider: 'BDropdownDivider',
      icon: TwIcon,
      modal: 'BModal',
      sidebar: 'BOffcanvas',
      tabs: 'BTabs',
      tab: 'BTab',
      tooltip: 'BTooltip',
      link: {
        setup:
          (_: any, { slots }: any) =>
          () =>
            h('a', { class: 'tw-text-[var(--pb-color-primary,#2563eb)] hover:tw-underline' }, slots.default?.())
      },
      row: wrapDiv('pb-row'),
      col: NativeCol,
      container: NativeContainer,
      avatar: wrapSpan('tw-inline-flex tw-items-center tw-justify-center tw-rounded-full tw-bg-gray-200 tw-w-8 tw-h-8'),
      badge: wrapSpan(
        'tw-inline-flex tw-items-center tw-px-2 tw-py-0.5 tw-rounded-full tw-text-xs tw-font-medium tw-bg-[color-mix(in_srgb,var(--pb-color-primary,#2563eb)_12%,transparent)] tw-text-[var(--pb-color-primary,#2563eb)]'
      ),
      listGroup: {
        setup:
          (_: any, { slots }: any) =>
          () =>
            h(
              'ul',
              { class: 'tw-divide-y tw-divide-gray-200 tw-rounded tw-border tw-border-gray-200' },
              slots.default?.()
            )
      },
      listGroupItem: {
        setup:
          (_: any, { slots }: any) =>
          () =>
            h('li', { class: 'tw-px-4 tw-py-3' }, slots.default?.())
      },
      formCheckbox: 'BFormCheckbox',
      formInput: 'BFormInput',
      collapse: 'BCollapse'
    },
    // Each entry unwraps `.default` itself: a dynamic import() resolves to a frozen module namespace without
    // the `__esModule` flag, which not every async-component resolver (SSR) sees past.
    templates: {
      sections: {
        render: {
          hero: defineAsyncComponent(() => import('../../sections/render/tailwind/Hero.vue').then(m => m.default)),
          cta: defineAsyncComponent(() => import('../../sections/render/tailwind/Cta.vue').then(m => m.default)),
          statistics: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Statistics.vue').then(m => m.default)
          ),
          about: defineAsyncComponent(() => import('../../sections/render/tailwind/About.vue').then(m => m.default)),
          cards: defineAsyncComponent(() => import('../../sections/render/tailwind/Cards.vue').then(m => m.default)),
          'vertical-cards': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/VerticalCards.vue').then(m => m.default)
          ),
          price: defineAsyncComponent(() => import('../../sections/render/tailwind/Price.vue').then(m => m.default)),
          faq: defineAsyncComponent(() => import('../../sections/render/tailwind/Faq.vue').then(m => m.default)),
          slider: defineAsyncComponent(() => import('../../sections/render/tailwind/Slider.vue').then(m => m.default)),
          testimonial: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Testimonial.vue').then(m => m.default)
          ),
          team: defineAsyncComponent(() => import('../../sections/render/tailwind/Team.vue').then(m => m.default)),
          newsletter: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Newsletter.vue').then(m => m.default)
          ),
          search: defineAsyncComponent(() => import('../../sections/render/tailwind/Search.vue').then(m => m.default)),
          'link-list': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/LinkList.vue').then(m => m.default)
          ),
          comparison: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Comparison.vue').then(m => m.default)
          ),
          table: defineAsyncComponent(() => import('../../sections/render/tailwind/Table.vue').then(m => m.default)),
          'global-section': defineAsyncComponent(() =>
            import('../../sections/render/GlobalSection.vue').then(m => m.default)
          ),
          contacts: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Contacts.vue').then(m => m.default)
          ),
          'logo-cloud': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/LogoCloud.vue').then(m => m.default)
          ),
          footer: defineAsyncComponent(() => import('../../sections/render/tailwind/Footer.vue').then(m => m.default)),
          form: defineAsyncComponent(() => import('../../sections/render/tailwind/Form.vue').then(m => m.default)),
          'announcement-bar': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/AnnouncementBar.vue').then(m => m.default)
          ),
          'blog-list': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/BlogList.vue').then(m => m.default)
          ),
          'cards-row': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/CardsRow.vue').then(m => m.default)
          ),
          features: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Features.vue').then(m => m.default)
          ),
          gallery: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Gallery.vue').then(m => m.default)
          ),
          section: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Section.vue').then(m => m.default)
          ),
          'section-card': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/SectionCard.vue').then(m => m.default)
          ),
          timeline: defineAsyncComponent(() =>
            import('../../sections/render/tailwind/Timeline.vue').then(m => m.default)
          ),
          steps: defineAsyncComponent(() => import('../../sections/render/tailwind/Steps.vue').then(m => m.default)),
          'feature-rows': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/FeatureRows.vue').then(m => m.default)
          ),
          'pricing-table': defineAsyncComponent(() =>
            import('../../sections/render/tailwind/PricingTable.vue').then(m => m.default)
          )
        },
        edit: {}
      },
      blocks: {
        render: {
          card: defineAsyncComponent(() => import('../../blocks/render/tailwind/Card.vue').then(m => m.default)),
          'price-card': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/PriceCard.vue').then(m => m.default)
          ),
          'faq-item': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/FaqItem.vue').then(m => m.default)
          ),
          'slide-item': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/SlideItem.vue').then(m => m.default)
          ),
          'testimonial-item': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/TestimonialItem.vue').then(m => m.default)
          ),
          'team-member': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/TeamMember.vue').then(m => m.default)
          ),
          'footer-column': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/FooterColumn.vue').then(m => m.default)
          ),
          'blog-post': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/BlogPost.vue').then(m => m.default)
          ),
          'icon-card': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/IconCard.vue').then(m => m.default)
          ),
          'timeline-item': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/TimelineItem.vue').then(m => m.default)
          ),
          'step-item': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/StepItem.vue').then(m => m.default)
          ),
          'feature-row': defineAsyncComponent(() =>
            import('../../blocks/render/tailwind/FeatureRow.vue').then(m => m.default)
          )
        },
        edit: {}
      },
      elements: {
        render: {
          badge: defineAsyncComponent(() => import('../../elements/render/tailwind/Badge.vue').then(m => m.default)),
          button: defineAsyncComponent(() => import('../../elements/render/tailwind/Button.vue').then(m => m.default)),
          column: defineAsyncComponent(() => import('../../elements/render/tailwind/Column.vue').then(m => m.default)),
          header: defineAsyncComponent(() => import('../../elements/render/tailwind/Header.vue').then(m => m.default)),
          image: defineAsyncComponent(() => import('../../elements/render/tailwind/Image.vue').then(m => m.default)),
          raw: defineAsyncComponent(() => import('../../elements/render/tailwind/Raw.vue').then(m => m.default)),
          text: defineAsyncComponent(() => import('../../elements/render/tailwind/Text.vue').then(m => m.default)),
          video: defineAsyncComponent(() => import('../../elements/render/tailwind/Video.vue').then(m => m.default))
        },
        edit: {}
      }
    },
    getThemeColorTokens: () => TAILWIND_THEME_TOKENS,
    iconClass: (name: string) => (name ? `bi bi-${name}` : '')
  };
}
